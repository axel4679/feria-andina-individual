import { pool, type PoolTransaccional } from '../db.js';
import type { CrearPedidoEntrada, ItemPedidoEntrada } from '../validaciones/pedidos.validaciones.js';

/**
 * Error de regla de negocio en pedidos con su código HTTP correspondiente del contrato.
 */
export class ErrorNegocioPedido extends Error {
  readonly codigoHttp: 400 | 404 | 409;

  constructor(codigoHttp: 400 | 404 | 409, mensaje: string) {
    super(mensaje);
    this.name = 'ErrorNegocioPedido';
    this.codigoHttp = codigoHttp;
  }
}

interface FilaId {
  id: number;
}

interface FilaProductoPedido {
  id: number;
  cooperativa_id: number;
  stock: number;
}

/**
 * Suma las cantidades solicitadas por `productoId` para validar el stock acumulado
 * incluso cuando un mismo producto aparece repetido en varios ítems.
 */
function agruparCantidadesPorProducto(
  items: readonly ItemPedidoEntrada[]
): Map<number, number> {
  const totales = new Map<number, number>();
  for (const item of items) {
    totales.set(item.productoId, (totales.get(item.productoId) ?? 0) + item.cantidad);
  }
  return totales;
}

/**
 * Crea un pedido en estado `pendiente` dentro de una transacción SQL.
 * Verifica existencia de cooperativa y productos, pertenencia a la misma cooperativa,
 * stock acumulado suficiente y descuenta el inventario de forma atómica.
 *
 * @param entrada - Datos validados del pedido (`cooperativaId` e `items`).
 * @param poolDb - Pool transaccional de PostgreSQL.
 * @returns Objeto con el `id` del pedido creado.
 */
export async function crearPedido(
  entrada: CrearPedidoEntrada,
  poolDb: PoolTransaccional = pool
): Promise<{ id: number }> {
  const cliente = await poolDb.connect();

  try {
    await cliente.query('BEGIN');

    const resCooperativa = await cliente.query<FilaId>(
      'SELECT id FROM cooperativas WHERE id = $1',
      [entrada.cooperativaId]
    );
    if (resCooperativa.rows.length === 0) {
      throw new ErrorNegocioPedido(404, 'Cooperativa no encontrada');
    }

    const cantidadesPorProducto = agruparCantidadesPorProducto(entrada.items);

    const productosLeidos = new Map<number, FilaProductoPedido>();

    for (const [productoId, cantidadTotal] of cantidadesPorProducto.entries()) {
      const resProducto = await cliente.query<FilaProductoPedido>(
        'SELECT id, cooperativa_id, stock FROM productos WHERE id = $1',
        [productoId]
      );
      if (resProducto.rows.length === 0) {
        throw new ErrorNegocioPedido(404, 'Producto no encontrado');
      }

      const producto = resProducto.rows[0];
      if (producto.cooperativa_id !== entrada.cooperativaId) {
        throw new ErrorNegocioPedido(
          400,
          'Todos los productos deben pertenecer a la cooperativa del pedido'
        );
      }

      if (producto.stock < cantidadTotal) {
        throw new ErrorNegocioPedido(409, 'Stock insuficiente para el producto solicitado');
      }

      productosLeidos.set(productoId, producto);
    }

    const resPedido = await cliente.query<FilaId>(
      'INSERT INTO pedidos (cooperativa_id, estado) VALUES ($1, $2) RETURNING id',
      [entrada.cooperativaId, 'pendiente']
    );
    const pedidoId = resPedido.rows[0].id;

    for (const item of entrada.items) {
      await cliente.query(
        'INSERT INTO items_pedido (pedido_id, producto_id, cantidad) VALUES ($1, $2, $3)',
        [pedidoId, item.productoId, item.cantidad]
      );
    }

    for (const [productoId, cantidadTotal] of cantidadesPorProducto.entries()) {
      const productoActual = productosLeidos.get(productoId)!;
      const nuevoStock = productoActual.stock - cantidadTotal;
      const resDescuento = await cliente.query<FilaId>(
        'UPDATE productos SET stock = $1 WHERE id = $2 AND stock = $3 RETURNING id',
        [nuevoStock, productoId, productoActual.stock]
      );
      if (resDescuento.rows.length === 0) {
        throw new ErrorNegocioPedido(409, 'Stock insuficiente para el producto solicitado');
      }
    }

    await cliente.query('COMMIT');
    return { id: pedidoId };
  } catch (error) {
    try {
      await cliente.query('ROLLBACK');
    } catch {
      // Se preserva el error original si el rollback falla tras un error de conexión.
    }
    throw error;
  } finally {
    cliente.release();
  }
}
