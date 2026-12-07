import { createHmac, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { Router, type NextFunction, type Request, type Response } from 'express';
import type { EjecutorConsulta } from './db.js';

const scrypt = promisify(scryptCallback);
const NOMBRE_COOKIE = 'feria_sesion';
const DURACION_SEGUNDOS = 60 * 60 * 8;
if (process.env.NODE_ENV === 'production' && (!process.env.AUTH_JWT_SECRET || Buffer.byteLength(process.env.AUTH_JWT_SECRET) < 32)) {
  throw new Error('AUTH_JWT_SECRET debe configurarse con al menos 32 bytes en producción');
}
const CLAVE_SECRETA = process.env.AUTH_JWT_SECRET ?? randomBytes(32).toString('base64url');

interface CuerpoToken {
  cooperativaId: number;
  rol: 'vendedor' | 'comprador';
  exp: number;
}

interface FilaCuenta {
  cooperativa_id: number;
  hash_contrasena: string;
  rol: 'vendedor' | 'comprador';
}

export interface LocalesSesion {
  cooperativaIdAutenticada?: number;
  rolAutenticado?: 'vendedor' | 'comprador';
}

function codificar(valor: string): string {
  return Buffer.from(valor).toString('base64url');
}

function firmarToken(cuerpo: CuerpoToken): string {
  const encabezado = codificar(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const carga = codificar(JSON.stringify(cuerpo));
  const contenido = `${encabezado}.${carga}`;
  const firma = createHmac('sha256', CLAVE_SECRETA).update(contenido).digest('base64url');
  return `${contenido}.${firma}`;
}

function verificarToken(token: string): CuerpoToken | null {
  const partes = token.split('.');
  if (partes.length !== 3) return null;
  const [encabezado, carga, firma] = partes;
  const contenido = `${encabezado}.${carga}`;
  const firmaEsperada = createHmac('sha256', CLAVE_SECRETA).update(contenido).digest();
  let firmaRecibida: Buffer;
  try {
    firmaRecibida = Buffer.from(firma, 'base64url');
  } catch {
    return null;
  }
  if (firmaRecibida.length !== firmaEsperada.length || !timingSafeEqual(firmaRecibida, firmaEsperada)) return null;
  try {
    const datosEncabezado: unknown = JSON.parse(Buffer.from(encabezado, 'base64url').toString('utf8'));
    if (typeof datosEncabezado !== 'object' || datosEncabezado === null || !('alg' in datosEncabezado) || datosEncabezado.alg !== 'HS256') return null;
    const cuerpo: unknown = JSON.parse(Buffer.from(carga, 'base64url').toString('utf8'));
    if (typeof cuerpo !== 'object' || cuerpo === null || !('cooperativaId' in cuerpo) || !('rol' in cuerpo) || !('exp' in cuerpo)) return null;
    const datos = cuerpo as Record<string, unknown>;
    if (!Number.isSafeInteger(datos.cooperativaId) || (datos.cooperativaId as number) <= 0 || (datos.rol !== 'vendedor' && datos.rol !== 'comprador') || !Number.isSafeInteger(datos.exp) || (datos.exp as number) <= Math.floor(Date.now() / 1000)) return null;
    return { cooperativaId: datos.cooperativaId as number, rol: datos.rol, exp: datos.exp as number };
  } catch {
    return null;
  }
}

function leerCookie(req: Request): string | null {
  const encabezado = req.headers.cookie;
  if (!encabezado) return null;
  const entrada = encabezado.split(';').map((parte) => parte.trim()).find((parte) => parte.startsWith(`${NOMBRE_COOKIE}=`));
  if (!entrada) return null;
  try {
    return decodeURIComponent(entrada.slice(NOMBRE_COOKIE.length + 1));
  } catch {
    return null;
  }
}

function opcionesCookie(): string {
  const segura = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `Path=/; HttpOnly; SameSite=Lax; Max-Age=${DURACION_SEGUNDOS}${segura}`;
}

export function protegerRuta(_req: Request, res: Response<unknown, LocalesSesion>, next: NextFunction): void {
  const token = leerCookie(_req);
  const sesion = token ? verificarToken(token) : null;
  if (!sesion) {
    res.status(401).json({ error: 'Sesión ausente o vencida' });
    return;
  }
  res.locals.cooperativaIdAutenticada = sesion.cooperativaId;
  res.locals.rolAutenticado = sesion.rol;
  next();
}

export function exigirRolVendedor(_req: Request, res: Response<unknown, LocalesSesion>, next: NextFunction): void {
  if (res.locals.rolAutenticado !== 'vendedor') {
    res.status(403).json({ error: 'Se requiere el rol vendedor' });
    return;
  }
  next();
}

export function emitirCookieSesion(res: Response, cooperativaId: number, rol: 'vendedor' | 'comprador'): void {
  const token = firmarToken({ cooperativaId, rol, exp: Math.floor(Date.now() / 1000) + DURACION_SEGUNDOS });
  res.setHeader('Set-Cookie', `${NOMBRE_COOKIE}=${encodeURIComponent(token)}; ${opcionesCookie()}`);
}

export function crearSesionRouter(ejecutor: EjecutorConsulta) {
  const router = Router();
  router.post('/sesion', async (req: Request, res: Response<unknown, LocalesSesion>, next: NextFunction) => {
    const cuerpo: unknown = req.body;
    if (typeof cuerpo !== 'object' || cuerpo === null || Array.isArray(cuerpo)) {
      res.status(400).json({ error: 'cooperativaId y contraseña son obligatorios' }); return;
    }
    const datos = cuerpo as Record<string, unknown>;
    if (!Number.isSafeInteger(datos.cooperativaId) || (datos.cooperativaId as number) <= 0 || (datos.cooperativaId as number) > 2_147_483_647 || typeof datos.contrasena !== 'string' || datos.contrasena.length < 1 || datos.contrasena.length > 200) {
      res.status(400).json({ error: 'cooperativaId y contraseña son obligatorios' }); return;
    }
    try {
      const resultado = await ejecutor.query<FilaCuenta>('SELECT cooperativa_id, hash_contrasena, rol FROM cuentas_cooperativa WHERE cooperativa_id = $1', [datos.cooperativaId]);
      const cuenta = resultado.rows[0];
      const valida = cuenta ? await verificarContrasena(datos.contrasena, cuenta.hash_contrasena) : false;
      if (!cuenta || !valida) { res.status(401).json({ error: 'Credenciales inválidas' }); return; }
      emitirCookieSesion(res, cuenta.cooperativa_id, cuenta.rol);
      res.status(200).json({ cooperativaId: cuenta.cooperativa_id, rol: cuenta.rol });
    } catch (error) { next(error); }
  });
  router.get('/sesion', protegerRuta, (req: Request, res: Response<unknown, LocalesSesion>) => {
    res.status(200).json({ cooperativaId: res.locals.cooperativaIdAutenticada, rol: res.locals.rolAutenticado });
  });
  router.delete('/sesion', (_req: Request, res: Response) => {
    const segura = process.env.NODE_ENV === 'production' ? '; Secure' : '';
    res.setHeader('Set-Cookie', `${NOMBRE_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${segura}`);
    res.status(204).end();
  });
  return router;
}

export async function crearHashContrasena(contrasena: string): Promise<string> {
  const sal = randomBytes(16).toString('base64url');
  const hash = await scrypt(contrasena, sal, 64) as Buffer;
  return `scrypt$${sal}$${hash.toString('base64url')}`;
}

async function verificarContrasena(contrasena: string, valor: string): Promise<boolean> {
  const [algoritmo, sal, hashGuardado] = valor.split('$');
  if (algoritmo !== 'scrypt' || !sal || !hashGuardado) return false;
  const hash = await scrypt(contrasena, sal, 64) as Buffer;
  const esperado = Buffer.from(hashGuardado, 'base64url');
  return esperado.length === hash.length && timingSafeEqual(hash, esperado);
}
