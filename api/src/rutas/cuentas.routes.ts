import { Router } from 'express';
import { crearRegistroCuentaControlador } from '../controladores/cuentas.controller.js';
import { pool, type PoolTransaccional } from '../db.js';
import { validarRegistroCuenta } from '../validaciones/cuentas.validaciones.js';

export function crearCuentasRouter(poolDb: PoolTransaccional = pool): Router {
  const router = Router();
  router.post('/registro', validarRegistroCuenta, crearRegistroCuentaControlador(poolDb));
  return router;
}
