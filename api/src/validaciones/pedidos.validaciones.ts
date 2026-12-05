import type { NextFunction, Request, Response } from 'express';

/** Límite máximo de entero con signo de 32 bits en PostgreSQL (`INTEGER`). */
const MAX_ENTERO_PG = 2_147_483_647;

/**
 * Ítem solicitado en el cuerpo de `POST /pedidos`.
 */
export interface ItemPedidoEntrada {
  productoId: number;
  cantidad: number;
}

/**
 * Cuerpo validado de `POST /pedidos`.
 */
export interface CrearPedidoEntrada {
  cooperativaId: number;
  items: ItemPedidoEntrada[];
}

/**
 * Datos validados para `PATCH /pedidos/:id/estado`.
 */
export interface ActualizarEstadoPedidoEntrada {
  id: number;
  cooperativaId: number;
  estado: 'preparado';
}

/**
 * Tipado estricto de `res.locals` para los endpoints de pedidos.
 */
export interface LocalsPedidos {
  crearPedido?: CrearPedidoEntrada;
  cooperativaIdPedidos?: number;
  cooperativaIdPedido?: number;
  pedidoId?: number;
  actualizarEstadoPedido?: ActualizarEstadoPedidoEntrada;
}

/**
 * Convierte un parámetro en cadena (query o route param) a entero positivo de 32 bits.
 */
function parsearEnteroPositivoCadena(valor: unknown): number | null {
  if (typeof valor !== 'string') {
    return null;
  }
  const limpio = valor.trim();
  if (!/^\d+$/.test(limpio)) {
    return null;
  }
  const numero = Number(limpio);
  if (!Number.isSafeInteger(numero) || numero <= 0 || numero > MAX_ENTERO_PG) {
    return null;
  }
  return numero;
}

/**
 * Verifica que un valor sea un número entero positivo dentro del rango de 32 bits.
 */
function esEnteroPositivo(valor: unknown): valor is number {
  return (
    typeof valor === 'number' &&
    Number.isSafeInteger(valor) &&
    valor > 0 &&
    valor <= MAX_ENTERO_PG
  );
}

/**
 * Valida el cuerpo de `POST /pedidos`: `cooperativaId` entero positivo e `items`
 * no vacío donde cada elemento tiene `productoId` y `cantidad` enteros positivos.
 *
 * @param req - Solicitud HTTP con el cuerpo JSON del pedido.
 * @param res - Respuesta HTTP; ante fallo responde `400` con `{ error }`.
 * @param next - Callback para continuar hacia el controlador.
 */
export function validarCrearPedido(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const cuerpo: unknown = req.body;
  if (typeof cuerpo !== 'object' || cuerpo === null || Array.isArray(cuerpo)) {
    res.status(400).json({ error: 'El cuerpo del pedido es inválido' });
    return;
  }

  const datos = cuerpo as Record<string, unknown>;
  if (!esEnteroPositivo(datos.cooperativaId)) {
    res.status(400).json({ error: 'cooperativaId debe ser un entero positivo' });
    return;
  }

  if (!Array.isArray(datos.items) || datos.items.length === 0) {
    res.status(400).json({ error: 'El pedido debe incluir al menos un ítem' });
    return;
  }

  const itemsValidados: ItemPedidoEntrada[] = [];
  for (const item of datos.items) {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      res.status(400).json({ error: 'Cada ítem del pedido debe ser un objeto válido' });
      return;
    }
    const registro = item as Record<string, unknown>;
    if (!esEnteroPositivo(registro.productoId) || !esEnteroPositivo(registro.cantidad)) {
      res.status(400).json({
        error: 'Cada ítem debe tener productoId y cantidad enteros positivos',
      });
      return;
    }
    itemsValidados.push({
      productoId: registro.productoId,
      cantidad: registro.cantidad,
    });
  }

  res.locals.crearPedido = {
    cooperativaId: datos.cooperativaId,
    items: itemsValidados,
  } satisfies CrearPedidoEntrada;

  next();
}

/**
 * Valida el parámetro de consulta `cooperativaId` en `GET /pedidos`.
 */
export function validarListarPedidos(
  req: Request,
  res: Response<unknown, LocalsPedidos>,
  next: NextFunction
): void {
  const cooperativaId = parsearEnteroPositivoCadena(req.query.cooperativaId);
  if (cooperativaId === null) {
    res.status(400).json({ error: 'cooperativaId debe ser un entero positivo' });
    return;
  }
  res.locals.cooperativaIdPedidos = cooperativaId;
  next();
}

/**
 * Valida el parámetro de ruta `:id` en `GET /pedidos/:id`.
 */
export function validarIdPedido(
  req: Request,
  res: Response<unknown, LocalsPedidos>,
  next: NextFunction
): void {
  const id = parsearEnteroPositivoCadena(req.params.id);
  if (id === null) {
    res.status(400).json({ error: 'id inválido' });
    return;
  }
  res.locals.pedidoId = id;
  next();
}

/**
 * Valida la cooperativa solicitante para consultar o modificar un pedido por ID.
 */
export function validarCooperativaIdPedido(
  req: Request,
  res: Response<unknown, LocalsPedidos>,
  next: NextFunction
): void {
  const cooperativaId = parsearEnteroPositivoCadena(req.query.cooperativaId);
  if (cooperativaId === null) {
    res.status(400).json({ error: 'cooperativaId debe ser un entero positivo' });
    return;
  }
  res.locals.cooperativaIdPedido = cooperativaId;
  next();
}

/**
 * Valida el parámetro `:id` y el estado destino (`preparado`) en `PATCH /pedidos/:id/estado`.
 */
export function validarActualizarEstadoPedido(
  req: Request,
  res: Response<unknown, LocalsPedidos>,
  next: NextFunction
): void {
  const id = parsearEnteroPositivoCadena(req.params.id);
  if (id === null) {
    res.status(400).json({ error: 'id inválido' });
    return;
  }

  const cuerpo: unknown = req.body;
  if (typeof cuerpo !== 'object' || cuerpo === null || Array.isArray(cuerpo)) {
    res.status(400).json({ error: 'El cuerpo de actualización de estado es inválido' });
    return;
  }

  const estado = (cuerpo as Record<string, unknown>).estado;
  if (estado !== 'preparado') {
    res.status(400).json({ error: 'El estado permitido es preparado' });
    return;
  }

  const cooperativaId = res.locals.cooperativaIdPedido;
  if (!cooperativaId) {
    res.status(400).json({ error: 'cooperativaId debe ser un entero positivo' });
    return;
  }

  res.locals.actualizarEstadoPedido = { id, cooperativaId, estado };
  next();
}
