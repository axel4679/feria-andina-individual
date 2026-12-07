import { Router } from 'express';
import {
  crearActualizarEstadoPedidoControlador,
  crearListarPedidosControlador,
  crearObtenerPedidoControlador,
  crearPedidoControlador,
} from '../controladores/pedidos.controller.js';
import { pool, type PoolTransaccional } from '../db.js';
import { exigirRolVendedor } from '../autenticacion.js';
import {
  validarActualizarEstadoPedido,
  validarCooperativaIdPedido,
  validarCrearPedido,
  validarIdPedido,
  validarListarPedidos,
} from '../validaciones/pedidos.validaciones.js';

/**
 * Crea el router de pedidos de Feria Andina.
 * Expone `GET /pedidos`, `GET /pedidos/:id`, `POST /pedidos` y `PATCH /pedidos/:id/estado`.
 *
 * @param poolDb - Pool transaccional de PostgreSQL (inyectable para tests de integración y demo).
 */
export function crearPedidosRouter(poolDb: PoolTransaccional = pool): Router {
  const router = Router();
  router.get('/pedidos', validarListarPedidos, crearListarPedidosControlador(poolDb));
  router.get(
    '/pedidos/:id',
    validarIdPedido,
    validarCooperativaIdPedido,
    crearObtenerPedidoControlador(poolDb)
  );
  router.post('/pedidos', validarCrearPedido, crearPedidoControlador(poolDb));
  router.patch(
    '/pedidos/:id/estado',
    exigirRolVendedor,
    validarIdPedido,
    validarCooperativaIdPedido,
    validarActualizarEstadoPedido,
    crearActualizarEstadoPedidoControlador(poolDb)
  );
  return router;
}

const pedidosRouter = crearPedidosRouter();

export default pedidosRouter;
