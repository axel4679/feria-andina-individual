import type { NextFunction, Request, Response } from 'express';
import { listarProductosPorCooperativa } from '../servicios/productos.service.js';
import type { LocalsProductos } from '../validaciones/productos.validaciones.js';

/**
 * Controlador de `GET /productos`.
 * Lee los parámetros previamente validados y responde `200` con el listado de productos.
 *
 * @param _req - Solicitud HTTP (no utilizada directamente tras la validación).
 * @param res - Respuesta HTTP con `res.locals.consultaProductos` tipado.
 * @param next - Callback para delegar errores inesperados al manejador global.
 */
export async function obtenerProductos(
  _req: Request,
  res: Response<unknown, LocalsProductos>,
  next: NextFunction
): Promise<void> {
  try {
    const consulta = res.locals.consultaProductos;
    if (!consulta) {
      next(new Error('Consulta de productos no validada antes del controlador'));
      return;
    }
    const productos = await listarProductosPorCooperativa(consulta);
    res.status(200).json(productos);
  } catch (error) {
    next(error);
  }
}
