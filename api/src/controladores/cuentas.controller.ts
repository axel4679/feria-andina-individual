import type { NextFunction, Request, Response } from 'express';
import { emitirCookieSesion } from '../autenticacion.js';
import { pool, type PoolTransaccional } from '../db.js';
import { registrarCuenta } from '../servicios/cuentas.service.js';
import type { LocalesRegistro } from '../validaciones/cuentas.validaciones.js';

export function crearRegistroCuentaControlador(poolDb: PoolTransaccional = pool) {
  return async function manejarRegistroCuenta(
    _req: Request,
    res: Response<unknown, LocalesRegistro>,
    next: NextFunction
  ): Promise<void> {
    try {
      const registro = res.locals.registroCuenta;
      if (!registro) {
        next(new Error('Datos de registro no validados'));
        return;
      }
      const cuenta = await registrarCuenta(registro, poolDb);
      emitirCookieSesion(res, cuenta.cooperativaId, cuenta.rol);
      res.status(201).json(cuenta);
    } catch (error) {
      next(error);
    }
  };
}
