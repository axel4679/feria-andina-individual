import type { NextFunction, Request, Response } from 'express';
import { pool, type PoolTransaccional } from '../db.js';
import {
  actualizarEstadoPedido,
  crearPedido,
  ErrorNegocioPedido,
  listarPedidosPorCooperativa,
  obtenerPedidoPorId,
} from '../servicios/pedidos.service.js';
import type { LocalsPedidos } from '../validaciones/pedidos.validaciones.js';

/**
 * Construye el controlador de `POST /pedidos` vinculado a un pool de base de datos.
 *
 * @param poolDb - Pool transaccional utilizado para crear el pedido.
 */
export function crearPedidoControlador(poolDb: PoolTransaccional = pool) {
  return async function manejarCrearPedido(
    _req: Request,
    res: Response<unknown, LocalsPedidos>,
    next: NextFunction
  ): Promise<void> {
    try {
      const entrada = res.locals.crearPedido;
      if (!entrada) {
        next(new Error('Datos de creación de pedido no validados'));
        return;
      }
      const pedidoCreado = await crearPedido(entrada, poolDb);
      res.status(201).json(pedidoCreado);
    } catch (error) {
      if (error instanceof ErrorNegocioPedido) {
        res.status(error.codigoHttp).json({ error: error.message });
        return;
      }
      next(error);
    }
  };
}

/**
 * Construye el controlador de `GET /pedidos` para listar los pedidos de una cooperativa.
 *
 * @param poolDb - Pool transaccional de PostgreSQL.
 */
export function crearListarPedidosControlador(poolDb: PoolTransaccional = pool) {
  return async function manejarListarPedidos(
    _req: Request,
    res: Response<unknown, LocalsPedidos>,
    next: NextFunction
  ): Promise<void> {
    try {
      const cooperativaId = res.locals.cooperativaIdPedidos;
      const rol = res.locals.rolPedidos;
      if (!cooperativaId || !rol) {
        next(new Error('cooperativaId no validado para listar pedidos'));
        return;
      }
      const pedidos = await listarPedidosPorCooperativa(cooperativaId, rol, poolDb);
      res.status(200).json(pedidos);
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Construye el controlador de `GET /pedidos/:id`.
 *
 * @param poolDb - Pool transaccional de PostgreSQL.
 */
export function crearObtenerPedidoControlador(poolDb: PoolTransaccional = pool) {
  return async function manejarObtenerPedido(
    _req: Request,
    res: Response<unknown, LocalsPedidos>,
    next: NextFunction
  ): Promise<void> {
    try {
      const id = res.locals.pedidoId;
      const cooperativaId = res.locals.cooperativaIdPedido;
      const rol = res.locals.rolPedidos;
      if (!id || !cooperativaId || !rol) {
        next(new Error('id o cooperativa de pedido no validados'));
        return;
      }
      const pedido = await obtenerPedidoPorId(id, cooperativaId, rol, poolDb);
      if (!pedido) {
        res.status(404).json({ error: 'Pedido no encontrado' });
        return;
      }
      res.status(200).json(pedido);
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Construye el controlador de `PATCH /pedidos/:id/estado`.
 *
 * @param poolDb - Pool transaccional de PostgreSQL.
 */
export function crearActualizarEstadoPedidoControlador(poolDb: PoolTransaccional = pool) {
  return async function manejarActualizarEstadoPedido(
    _req: Request,
    res: Response<unknown, LocalsPedidos>,
    next: NextFunction
  ): Promise<void> {
    try {
      const datos = res.locals.actualizarEstadoPedido;
      if (!datos) {
        next(new Error('Datos de actualización de estado no validados'));
        return;
      }
      const pedido = await actualizarEstadoPedido(
        datos.id,
        datos.estado,
        datos.cooperativaId,
        poolDb
      );
      if (!pedido) {
        res.status(404).json({ error: 'Pedido no encontrado' });
        return;
      }
      res.status(200).json(pedido);
    } catch (error) {
      next(error);
    }
  };
}
