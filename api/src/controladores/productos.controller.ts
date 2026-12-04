import type { NextFunction, Request, Response } from 'express';
import { pool, type EjecutorConsulta } from '../db.js';
import { listarProductosPorCooperativa } from '../servicios/productos.service.js';
import type { LocalsProductos } from '../validaciones/productos.validaciones.js';

/**
 * Construye el controlador de `GET /productos` vinculado a un ejecutor SQL.
 *
 * @param ejecutor - Pool o cliente de PostgreSQL compatible con consultas parametrizadas.
 */
export function crearObtenerProductosControlador(ejecutor: EjecutorConsulta = pool) {
  return async function obtenerProductos(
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
      const productos = await listarProductosPorCooperativa(consulta, ejecutor);
      res.status(200).json(productos);
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Controlador por defecto de `GET /productos` usando el pool principal.
 */
export const obtenerProductos = crearObtenerProductosControlador();
