import type { NextFunction, Request, Response } from 'express';
import { pool, type EjecutorConsulta } from '../db.js';
import { actualizarProductoVendedor, crearProductoVendedor, listarProductosPorCooperativa } from '../servicios/productos.service.js';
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

export function crearProductoControlador(ejecutor: EjecutorConsulta = pool) {
  return async function manejarCrearProducto(
    _req: Request,
    res: Response<unknown, LocalsProductos>,
    next: NextFunction
  ): Promise<void> {
    try {
      const entrada = res.locals.entradaProducto;
      const cooperativaId = res.locals.cooperativaIdAutenticada;
      if (!entrada || !cooperativaId) {
        next(new Error('Datos de creación de producto no validados'));
        return;
      }
      res.status(201).json(await crearProductoVendedor(entrada, cooperativaId, ejecutor));
    } catch (error) {
      next(error);
    }
  };
}

export function actualizarProductoControlador(ejecutor: EjecutorConsulta = pool) {
  return async function manejarActualizarProducto(
    _req: Request,
    res: Response<unknown, LocalsProductos>,
    next: NextFunction
  ): Promise<void> {
    try {
      const entrada = res.locals.entradaProducto;
      const id = res.locals.idProducto;
      const cooperativaId = res.locals.cooperativaIdAutenticada;
      if (!entrada || !id || !cooperativaId) {
        next(new Error('Datos de actualización de producto no validados'));
        return;
      }
      const producto = await actualizarProductoVendedor(id, entrada, cooperativaId, ejecutor);
      if (!producto) {
        res.status(404).json({ error: 'Producto no encontrado' });
        return;
      }
      res.status(200).json(producto);
    } catch (error) {
      next(error);
    }
  };
}
