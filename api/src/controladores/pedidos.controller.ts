import type { NextFunction, Request, Response } from 'express';
import { pool, type PoolTransaccional } from '../db.js';
import { crearPedido, ErrorNegocioPedido } from '../servicios/pedidos.service.js';
import type { CrearPedidoEntrada } from '../validaciones/pedidos.validaciones.js';

/**
 * Construye el controlador de `POST /pedidos` vinculado a un pool de base de datos.
 *
 * @param poolDb - Pool transaccional utilizado para crear el pedido.
 */
export function crearPedidoControlador(poolDb: PoolTransaccional = pool) {
  return async function manejarCrearPedido(
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const entrada = res.locals.crearPedido as CrearPedidoEntrada;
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
