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

interface FilaPedidoCabecera {
  id: number;
  cooperativa_id: number;
  estado: string;
}

interface FilaItemPedidoDetalle {
  producto_id: number;
  nombre: string;
  precio: number;
  cantidad: number;
}

/**
 * Ítem incluido en la lectura detallada de un pedido.
 */
export interface ItemPedidoDetalle {
  productoId: number;
  nombre: string;
  precio: number;
  cantidad: number;
}

/**
 * Pedido completo con su cooperativa, estado e ítems asociados.
 */
export interface PedidoDetalle {
  id: number;
  cooperativaId: number;
  estado: string;
  items: ItemPedidoDetalle[];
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

    const cantidadesPorProducto = agruparCantidadesPorProducto(entrada.items);

    const productosLeidos = new Map<number, FilaProductoPedido>();

    let cooperativaVendedoraId: number | null = null;
    for (const [productoId, cantidadTotal] of cantidadesPorProducto.entries()) {
      const resProducto = await cliente.query<FilaProductoPedido>(
        'SELECT id, cooperativa_id, stock FROM productos WHERE id = $1',
        [productoId]
      );
      if (resProducto.rows.length === 0) {
        throw new ErrorNegocioPedido(404, 'Producto no encontrado');
      }

      const producto = resProducto.rows[0];
      if (entrada.rol === 'vendedor' && producto.cooperativa_id !== entrada.cooperativaId) {
        throw new ErrorNegocioPedido(
          400,
          'Todos los productos deben pertenecer a la cooperativa del pedido'
        );
      }
      if (cooperativaVendedoraId !== null && cooperativaVendedoraId !== producto.cooperativa_id) {
        throw new ErrorNegocioPedido(400, 'Cada pedido debe contener productos de una sola cooperativa');
      }
      cooperativaVendedoraId = producto.cooperativa_id;

      if (producto.stock < cantidadTotal) {
        throw new ErrorNegocioPedido(409, 'Stock insuficiente para el producto solicitado');
      }

      productosLeidos.set(productoId, producto);
    }

    const resPedido = await cliente.query<FilaId>(
      'INSERT INTO pedidos (cooperativa_id, comprador_id, estado) VALUES ($1, $2, $3) RETURNING id',
      [cooperativaVendedoraId, entrada.rol === 'comprador' ? entrada.cooperativaId : null, 'pendiente']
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

async function cargarDetallePedido(
  cabecera: FilaPedidoCabecera,
  poolDb: PoolTransaccional
): Promise<PedidoDetalle> {
  const resItems = await poolDb.query<FilaItemPedidoDetalle>(
    `SELECT ip.producto_id, pr.nombre, pr.precio, ip.cantidad
     FROM items_pedido ip
     INNER JOIN productos pr ON pr.id = ip.producto_id
     WHERE ip.pedido_id = $1
     ORDER BY ip.id ASC`,
    [cabecera.id]
  );

  return {
    id: cabecera.id,
    cooperativaId: cabecera.cooperativa_id,
    estado: cabecera.estado,
    items: resItems.rows.map((fila) => ({
      productoId: fila.producto_id,
      nombre: fila.nombre,
      precio: fila.precio,
      cantidad: fila.cantidad,
    })),
  };
}

/**
 * Lista los pedidos de una cooperativa ordenados del más reciente al más antiguo.
 *
 * @param cooperativaId - Identificador de la cooperativa.
 * @param poolDb - Pool transaccional de PostgreSQL.
 */
export async function listarPedidosPorCooperativa(
  cooperativaId: number,
  rol: 'vendedor' | 'comprador',
  poolDb: PoolTransaccional = pool
): Promise<PedidoDetalle[]> {
  const resPedidos = rol === 'comprador'
    ? await poolDb.query<FilaPedidoCabecera>('SELECT id, cooperativa_id, estado FROM pedidos WHERE comprador_id = $1 ORDER BY id DESC', [cooperativaId])
    : await poolDb.query<FilaPedidoCabecera>('SELECT id, cooperativa_id, estado FROM pedidos WHERE cooperativa_id = $1 ORDER BY id DESC', [cooperativaId]);

  const detalles: PedidoDetalle[] = [];
  for (const cabecera of resPedidos.rows) {
    detalles.push(await cargarDetallePedido(cabecera, poolDb));
  }
  return detalles;
}

/**
 * Obtiene un pedido por su ID con su estado y sus ítems, o `null` si no existe.
 *
 * @param id - Identificador del pedido.
 * @param poolDb - Pool transaccional de PostgreSQL.
 */
export async function obtenerPedidoPorId(
  id: number,
  cooperativaId: number,
  rol: 'vendedor' | 'comprador',
  poolDb: PoolTransaccional = pool
): Promise<PedidoDetalle | null> {
  const resPedido = rol === 'comprador'
    ? await poolDb.query<FilaPedidoCabecera>('SELECT id, cooperativa_id, estado FROM pedidos WHERE id = $1 AND comprador_id = $2', [id, cooperativaId])
    : await poolDb.query<FilaPedidoCabecera>('SELECT id, cooperativa_id, estado FROM pedidos WHERE id = $1 AND cooperativa_id = $2', [id, cooperativaId]);
  if (resPedido.rows.length === 0) {
    return null;
  }
  return cargarDetallePedido(resPedido.rows[0], poolDb);
}

/**
 * Actualiza el estado de un pedido a `preparado` de forma idempotente.
 * Devuelve `null` si el pedido no existe.
 *
 * @param id - Identificador del pedido.
 * @param estado - Estado destino validado (`preparado`).
 * @param poolDb - Pool transaccional de PostgreSQL.
 */
export async function actualizarEstadoPedido(
  id: number,
  estado: 'preparado',
  cooperativaId: number,
  poolDb: PoolTransaccional = pool
): Promise<PedidoDetalle | null> {
  const resActualizado = await poolDb.query<FilaPedidoCabecera>(
    'UPDATE pedidos SET estado = $1 WHERE id = $2 AND cooperativa_id = $3 RETURNING id, cooperativa_id, estado',
    [estado, id, cooperativaId]
  );
  if (resActualizado.rows.length === 0) {
    return null;
  }
  return cargarDetallePedido(resActualizado.rows[0], poolDb);
}
