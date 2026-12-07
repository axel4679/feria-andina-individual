import { newDb } from 'pg-mem';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { crearApp } from './app.js';
import { crearHashContrasena } from './autenticacion.js';
import type { PoolTransaccional } from './db.js';

async function prepararApi() {
  const db = newDb();
  db.public.none(`
    CREATE TABLE cooperativas (id SERIAL PRIMARY KEY, nombre TEXT NOT NULL);
    CREATE TABLE cuentas_cooperativa (cooperativa_id INTEGER PRIMARY KEY REFERENCES cooperativas(id), hash_contrasena TEXT NOT NULL, rol TEXT NOT NULL DEFAULT 'vendedor' CHECK (rol IN ('vendedor', 'comprador')));
    INSERT INTO cooperativas (nombre) VALUES ('Cooperativa Quebrada');
  `);
  const { Pool } = db.adapters.createPg();
  const pool = new Pool() as unknown as PoolTransaccional;
  const hash = await crearHashContrasena('clave-segura-prueba');
  await pool.query('INSERT INTO cuentas_cooperativa (cooperativa_id, hash_contrasena) VALUES ($1, $2)', [1, hash]);
  return { app: crearApp(pool), db };
}

describe('autenticación por cooperativa', () => {
  afterEach(() => vi.restoreAllMocks());

  it('inicia sesión y emite JWT en cookie HttpOnly; no devuelve credenciales', async () => {
    const { app } = await prepararApi();
    const respuesta = await request(app).post('/sesion').send({ cooperativaId: 1, contrasena: 'clave-segura-prueba' });
    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual({ cooperativaId: 1, rol: 'vendedor' });
    expect(respuesta.headers['set-cookie'][0]).toContain('HttpOnly');
    expect(respuesta.headers['set-cookie'][0]).toContain('SameSite=Lax');
    expect(respuesta.headers['set-cookie'][0]).not.toContain('clave-segura-prueba');
  });

  it('rechaza contraseña incorrecta y cuenta inexistente sin revelar cuál falló', async () => {
    const { app } = await prepararApi();
    const incorrecta = await request(app).post('/sesion').send({ cooperativaId: 1, contrasena: 'incorrecta' });
    const inexistente = await request(app).post('/sesion').send({ cooperativaId: 99, contrasena: 'incorrecta' });
    expect(incorrecta.status).toBe(401);
    expect(inexistente.status).toBe(401);
    expect(incorrecta.body).toEqual({ error: 'Credenciales inválidas' });
    expect(inexistente.body).toEqual(incorrecta.body);
  });

  it('valida campos faltantes y protege rutas sin cookie', async () => {
    const { app } = await prepararApi();
    const faltantes = await request(app).post('/sesion').send({ cooperativaId: 1 });
    expect(faltantes.status).toBe(400);
    expect((await request(app).get('/sesion')).status).toBe(401);
    expect((await request(app).get('/productos')).status).toBe(401);
    expect((await request(app).post('/pedidos').send({})).status).toBe(401);
  });

  it('rechaza una sesión vencida', async () => {
    const { app } = await prepararApi();
    const agente = request.agent(app);
    await agente.post('/sesion').send({ cooperativaId: 1, contrasena: 'clave-segura-prueba' }).expect(200);
    const ahora = Date.now();
    vi.spyOn(Date, 'now').mockReturnValue(ahora + 9 * 60 * 60 * 1000);
    await agente.get('/sesion').expect(401);
  });

  it('cierra sesión y limpia la cookie', async () => {
    const { app } = await prepararApi();
    const agente = request.agent(app);
    await agente.post('/sesion').send({ cooperativaId: 1, contrasena: 'clave-segura-prueba' }).expect(200);
    const salida = await agente.delete('/sesion').expect(204);
    expect(salida.headers['set-cookie'][0]).toContain('Max-Age=0');
    await agente.get('/sesion').expect(401);
  });

  it('registra una cooperativa nueva como vendedor, guarda el hash y abre su sesión', async () => {
    const { app, db } = await prepararApi();
    const agente = request.agent(app);
    const contrasena = 'Vendedor-seguro-2026';
    const respuesta = await agente.post('/registro').send({ nombreCuenta: 'Cooperativa Nueva', rol: 'vendedor', contrasena, cooperativaId: 1 }).expect(201);
    expect(respuesta.body).toEqual({ cooperativaId: 2, rol: 'vendedor' });
    expect(respuesta.headers['set-cookie'][0]).toContain('HttpOnly');
    expect(await agente.get('/sesion').then((sesion) => sesion.body)).toEqual({ cooperativaId: 2, rol: 'vendedor' });
    const cuenta = db.public.one('SELECT cooperativa_id, hash_contrasena, rol FROM cuentas_cooperativa WHERE cooperativa_id = 2');
    expect(cuenta).toMatchObject({ cooperativa_id: 2, rol: 'vendedor' });
    expect(cuenta.hash_contrasena).not.toBe(contrasena);
    expect(cuenta.hash_contrasena).toMatch(/^scrypt\$/);
  });

  it('rechaza campos faltantes e inválidos de registro sin crear cooperativas', async () => {
    const { app, db } = await prepararApi();
    await request(app).post('/registro').send({ nombreCuenta: 'Nueva', rol: 'vendedor' }).expect(400);
    await request(app).post('/registro').send({ nombreCuenta: ' ', rol: 'vendedor', contrasena: 'Vendedor-seguro-2026' }).expect(400);
    await request(app).post('/registro').send({ nombreCuenta: 'Nueva', rol: 'admin', contrasena: 'Vendedor-seguro-2026' }).expect(400);
    await request(app).post('/registro').send({ nombreCuenta: 'Nueva', rol: 'vendedor', contrasena: 'corta' }).expect(400);
    await request(app).post('/registro').send({ nombreCuenta: 'Nueva', rol: 'vendedor', contrasena: 'x'.repeat(201) }).expect(400);
    await request(app).post('/registro').send({ nombreCuenta: 'x'.repeat(101), rol: 'vendedor', contrasena: 'Vendedor-seguro-2026' }).expect(400);
    expect(db.public.many('SELECT id FROM cooperativas')).toHaveLength(1);
  });

  it('devuelve error 500 genérico ante fallo de base de datos durante el registro', async () => {
    const { app, db } = await prepararApi();
    db.public.none("DELETE FROM cuentas_cooperativa; ALTER TABLE cuentas_cooperativa ADD CONSTRAINT rol_rechazado CHECK (rol <> 'vendedor')");
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const respuesta = await request(app).post('/registro').send({ nombreCuenta: 'Nueva', rol: 'vendedor', contrasena: 'Vendedor-seguro-2026' });
    expect(respuesta.status).toBe(500);
    expect(respuesta.body).toEqual({ error: 'Error interno del servidor' });
    expect(errorSpy).toHaveBeenCalledTimes(1);
  });

  it('registra una cuenta compradora con identidad aislada y rol no elevable', async () => {
    const { app, db } = await prepararApi();
    const agente = request.agent(app);
    const respuesta = await agente.post('/registro').send({ nombreCuenta: 'Ana Compradora', rol: 'comprador', contrasena: 'Compradora-segura-2026', cooperativaId: 1 }).expect(201);
    expect(respuesta.body).toEqual({ cooperativaId: 2, rol: 'comprador' });
    expect((await agente.get('/sesion')).body).toEqual({ cooperativaId: 2, rol: 'comprador' });
    expect(db.public.one('SELECT cooperativa_id, rol FROM cuentas_cooperativa WHERE cooperativa_id = 2')).toEqual({ cooperativa_id: 2, rol: 'comprador' });
  });
});
