import { Router } from 'express';
import { crearPedidoControlador } from '../controladores/pedidos.controller.js';
import { pool, type PoolTransaccional } from '../db.js';
import { validarCrearPedido } from '../validaciones/pedidos.validaciones.js';

/**
 * Crea el router de pedidos de Feria Andina.
 *
 * @param poolDb - Pool transaccional de PostgreSQL (inyectable para tests de integración).
 */
export function crearPedidosRouter(poolDb: PoolTransaccional = pool): Router {
  const router = Router();
  router.post('/pedidos', validarCrearPedido, crearPedidoControlador(poolDb));
  return router;
}

const pedidosRouter = crearPedidosRouter();

export default pedidosRouter;
