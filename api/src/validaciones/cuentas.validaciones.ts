import type { NextFunction, Request, Response } from 'express';

export interface RegistroCuentaValidado {
  nombreCuenta: string;
  rol: 'vendedor' | 'comprador';
  contrasena: string;
}

export interface LocalesRegistro {
  registroCuenta?: RegistroCuentaValidado;
}

export function validarRegistroCuenta(
  req: Request,
  res: Response<unknown, LocalesRegistro>,
  next: NextFunction
): void {
  const cuerpo: unknown = req.body;
  if (typeof cuerpo !== 'object' || cuerpo === null || Array.isArray(cuerpo)) {
    res.status(400).json({ error: 'Nombre, rol y contraseña son obligatorios' });
    return;
  }

  const datos = cuerpo as Record<string, unknown>;
  const nombreCuenta = typeof datos.nombreCuenta === 'string' ? datos.nombreCuenta.trim() : '';
  if (nombreCuenta.length < 2 || nombreCuenta.length > 100) {
    res.status(400).json({ error: 'El nombre debe tener entre 2 y 100 caracteres' });
    return;
  }
  if (datos.rol !== 'vendedor' && datos.rol !== 'comprador') {
    res.status(400).json({ error: 'El rol debe ser vendedor o comprador' });
    return;
  }
  if (typeof datos.contrasena !== 'string' || datos.contrasena.length < 12 || datos.contrasena.length > 200) {
    res.status(400).json({ error: 'La contraseña debe tener entre 12 y 200 caracteres' });
    return;
  }

  res.locals.registroCuenta = { nombreCuenta, rol: datos.rol, contrasena: datos.contrasena };
  next();
}
