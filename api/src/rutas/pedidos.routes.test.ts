import { newDb } from 'pg-mem';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { crearApp } from '../app.js';
import type { PoolTransaccional } from '../db.js';
import { crearHashContrasena } from '../autenticacion.js';

function crearBaseDePrueba() {
  const db = newDb();

  db.public.none(`
    CREATE TABLE cooperativas (
      id SERIAL PRIMARY KEY,
      nombre TEXT NOT NULL
    );
    CREATE TABLE cuentas_cooperativa (
      cooperativa_id INTEGER PRIMARY KEY REFERENCES cooperativas(id),
      hash_contrasena TEXT NOT NULL,
      rol TEXT NOT NULL DEFAULT 'vendedor' CHECK (rol IN ('vendedor', 'comprador'))
    );
    CREATE TABLE productos (
      id SERIAL PRIMARY KEY,
      cooperativa_id INTEGER NOT NULL REFERENCES cooperativas(id),
      nombre TEXT NOT NULL,
      precio INTEGER NOT NULL,
      stock INTEGER NOT NULL
    );
    CREATE TABLE pedidos (
      id SERIAL PRIMARY KEY,
      cooperativa_id INTEGER NOT NULL REFERENCES cooperativas(id),
      comprador_id INTEGER REFERENCES cooperativas(id),
      estado TEXT NOT NULL
    );
    CREATE TABLE items_pedido (
      id SERIAL PRIMARY KEY,
      pedido_id INTEGER NOT NULL REFERENCES pedidos(id),
      producto_id INTEGER NOT NULL REFERENCES productos(id),
      cantidad INTEGER NOT NULL
    );

    INSERT INTO cooperativas (nombre) VALUES ('Cooperativa Quebrada'), ('Cooperativa Puna');
    INSERT INTO productos (cooperativa_id, nombre, precio, stock) VALUES
      (1, 'Quinoa orgánica', 2500, 5),
      (1, 'Miel de monte', 3800, 3),
      (2, 'Papa andina', 1800, 10);
  `);

  const { Pool } = db.adapters.createPg();
  const poolPrueba = new Pool() as unknown as PoolTransaccional;
  return { db, poolPrueba, app: crearApp(poolPrueba) };
}

describe('POST /pedidos (integración con base de prueba)', () => {
  let contexto: ReturnType<typeof crearBaseDePrueba> & { agente: ReturnType<typeof request.agent>; agenteAjeno: ReturnType<typeof request.agent> };

  beforeEach(async () => {
    const base = crearBaseDePrueba();
    const hash = await crearHashContrasena('clave-prueba');
    await base.poolPrueba.query('INSERT INTO cuentas_cooperativa (cooperativa_id, hash_contrasena) VALUES ($1, $2)', [1, hash]);
    await base.poolPrueba.query('INSERT INTO cuentas_cooperativa (cooperativa_id, hash_contrasena) VALUES ($1, $2)', [2, hash]);
    contexto = { ...base, agente: request.agent(base.app), agenteAjeno: request.agent(base.app) };
    await contexto.agente.post('/sesion').send({ cooperativaId: 1, contrasena: 'clave-prueba' }).expect(200);
    await contexto.agenteAjeno.post('/sesion').send({ cooperativaId: 2, contrasena: 'clave-prueba' }).expect(200);
  });

  it('crea un pedido válido (201), guarda en estado pendiente y descuenta el stock hasta el límite 0', async () => {
    const respuesta = await contexto.agente
      .post('/pedidos')
      .send({
        cooperativaId: 1,
        items: [
          { productoId: 1, cantidad: 2 },
          { productoId: 2, cantidad: 3 },
        ],
      });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body).toEqual({ id: 1 });

    const pedidos = contexto.db.public.many('SELECT id, cooperativa_id, estado FROM pedidos');
    expect(pedidos).toEqual([{ id: 1, cooperativa_id: 1, estado: 'pendiente' }]);

    const productos = contexto.db.public.many(
      'SELECT id, stock FROM productos WHERE cooperativa_id = 1 ORDER BY id ASC'
    );
    expect(productos).toEqual([
      { id: 1, stock: 3 },
      { id: 2, stock: 0 },
    ]);
  });

  it('devuelve 400 cuando el pedido no tiene ítems o la cantidad es inválida', async () => {
    const sinItems = await contexto.agente
      .post('/pedidos')
      .send({ cooperativaId: 1, items: [] });

    expect(sinItems.status).toBe(400);
    expect(sinItems.body).toEqual({ error: 'El pedido debe incluir al menos un ítem' });

    const cantidadCero = await contexto.agente
      .post('/pedidos')
      .send({ cooperativaId: 1, items: [{ productoId: 1, cantidad: 0 }] });

    expect(cantidadCero.status).toBe(400);
    expect(cantidadCero.body).toEqual({
      error: 'Cada ítem debe tener productoId y cantidad enteros positivos',
    });
  });

  it('devuelve 400 cuando se intenta incluir un producto de otra cooperativa', async () => {
    const respuesta = await contexto.agente
      .post('/pedidos')
      .send({
        cooperativaId: 1,
        items: [{ productoId: 3, cantidad: 1 }],
      });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({
      error: 'Todos los productos deben pertenecer a la cooperativa del pedido',
    });
    expect(contexto.db.public.many('SELECT id FROM pedidos')).toHaveLength(0);
  });

  it('deriva la cooperativa autenticada aunque el cuerpo indique otra y devuelve 404 por producto ausente', async () => {
    const coopInexistente = await contexto.agente
      .post('/pedidos')
      .send({ cooperativaId: 99, items: [{ productoId: 1, cantidad: 1 }] });

    expect(coopInexistente.status).toBe(201);
    expect(contexto.db.public.one('SELECT cooperativa_id FROM pedidos WHERE id = 1')).toEqual({ cooperativa_id: 1 });

    const productoInexistente = await contexto.agente
      .post('/pedidos')
      .send({ cooperativaId: 1, items: [{ productoId: 99, cantidad: 1 }] });

    expect(productoInexistente.status).toBe(404);
  });

  it('devuelve 409 cuando falta stock acumulado entre ítems repetidos y revierte la transacción', async () => {
    const respuesta = await contexto.agente
      .post('/pedidos')
      .send({
        cooperativaId: 1,
        items: [
          { productoId: 1, cantidad: 3 },
          { productoId: 1, cantidad: 3 },
        ],
      });

    expect(respuesta.status).toBe(409);
    expect(respuesta.body).toEqual({ error: 'Stock insuficiente para el producto solicitado' });

    const pedidos = contexto.db.public.many('SELECT id FROM pedidos');
    expect(pedidos).toHaveLength(0);

    const stockQuinoa = contexto.db.public.one('SELECT stock FROM productos WHERE id = 1');
    expect(stockQuinoa).toEqual({ stock: 5 });
  });

  it('lista pedidos propios y no acepta cooperativaId del cliente como identidad', async () => {
    await contexto.agente
      .post('/pedidos')
      .send({ cooperativaId: 1, items: [{ productoId: 1, cantidad: 2 }] });

    const listado = await contexto.agente.get('/pedidos?cooperativaId=1');
    expect(listado.status).toBe(200);
    expect(listado.body).toEqual([
      {
        id: 1,
        cooperativaId: 1,
        estado: 'pendiente',
        items: [{ productoId: 1, nombre: 'Quinoa orgánica', precio: 2500, cantidad: 2 }],
      },
    ]);

    const suplantacion = await contexto.agente.get('/pedidos?cooperativaId=2');
    expect(suplantacion.body).toEqual(listado.body);
    await request(contexto.app).get('/pedidos').expect(401);
  });

  it('obtiene un pedido por ID en GET /pedidos/:id y maneja 400 y 404', async () => {
    await contexto.agente
      .post('/pedidos')
      .send({ cooperativaId: 1, items: [{ productoId: 2, cantidad: 1 }] });

    const encontrado = await contexto.agente.get('/pedidos/1?cooperativaId=1');
    expect(encontrado.status).toBe(200);
    expect(encontrado.body).toEqual({
      id: 1,
      cooperativaId: 1,
      estado: 'pendiente',
      items: [{ productoId: 2, nombre: 'Miel de monte', precio: 3800, cantidad: 1 }],
    });

    const idInvalido = await contexto.agente.get('/pedidos/abc?cooperativaId=1');
    expect(idInvalido.status).toBe(400);
    expect(idInvalido.body).toEqual({ error: 'id inválido' });

    const cooperativaAjena = await contexto.agenteAjeno.get('/pedidos/1');
    expect(cooperativaAjena.status).toBe(404);

    const sinCooperativa = await contexto.agente.get('/pedidos/1');
    expect(sinCooperativa.status).toBe(200);

    const noExiste = await contexto.agente.get('/pedidos/999?cooperativaId=1');
    expect(noExiste.status).toBe(404);
    expect(noExiste.body).toEqual({ error: 'Pedido no encontrado' });
  });

  it('marca un pedido como preparado en PATCH /pedidos/:id/estado (idempotente) y rechaza pendiente', async () => {
    await contexto.agente
      .post('/pedidos')
      .send({ cooperativaId: 1, items: [{ productoId: 1, cantidad: 1 }] });

    const cooperativaAjena = await contexto.agenteAjeno
      .patch('/pedidos/1/estado')
      .send({ estado: 'preparado' });
    expect(cooperativaAjena.status).toBe(404);
    expect(contexto.db.public.one('SELECT estado FROM pedidos WHERE id = 1')).toEqual({
      estado: 'pendiente',
    });

    const preparado = await contexto.agente
      .patch('/pedidos/1/estado?cooperativaId=1')
      .send({ estado: 'preparado' });

    expect(preparado.status).toBe(200);
    expect(preparado.body.estado).toBe('preparado');

    const repetido = await contexto.agente
      .patch('/pedidos/1/estado?cooperativaId=1')
      .send({ estado: 'preparado' });
    expect(repetido.status).toBe(200);
    expect(repetido.body.estado).toBe('preparado');

    const volverPendiente = await contexto.agente
      .patch('/pedidos/1/estado?cooperativaId=1')
      .send({ estado: 'pendiente' });
    expect(volverPendiente.status).toBe(400);

    const sinCooperativa = await contexto.agente
      .patch('/pedidos/1/estado')
      .send({ estado: 'preparado' });
    expect(sinCooperativa.status).toBe(200);

    const noExiste = await contexto.agente
      .patch('/pedidos/999/estado?cooperativaId=1')
      .send({ estado: 'preparado' });
    expect(noExiste.status).toBe(404);
  });

  it('permite comprar productos de un vendedor y aísla el historial del comprador', async () => {
    const comprador = request.agent(contexto.app);
    const registro = await comprador.post('/registro').send({
      nombreCuenta: 'Comprador de prueba', rol: 'comprador', contrasena: 'Comprador-seguro-2026',
    }).expect(201);
    expect(registro.body).toEqual({ cooperativaId: 3, rol: 'comprador' });

    const creado = await comprador.post('/pedidos').send({
      cooperativaId: 1,
      items: [{ productoId: 3, cantidad: 2 }],
    }).expect(201);
    expect(contexto.db.public.one(`SELECT cooperativa_id, comprador_id FROM pedidos WHERE id = ${creado.body.id}`))
      .toEqual({ cooperativa_id: 2, comprador_id: 3 });
    expect((await comprador.get('/pedidos')).body).toHaveLength(1);
    expect((await contexto.agenteAjeno.get('/pedidos')).body).toHaveLength(1);
    await contexto.agente.get(`/pedidos/${creado.body.id}`).expect(404);
    await comprador.patch(`/pedidos/${creado.body.id}/estado`).send({ estado: 'preparado' }).expect(403);

    const otroComprador = request.agent(contexto.app);
    await otroComprador.post('/registro').send({
      nombreCuenta: 'Otro comprador', rol: 'comprador', contrasena: 'Otro-comprador-seguro-2026',
    }).expect(201);
    expect((await otroComprador.get('/pedidos')).body).toEqual([]);
    await otroComprador.get(`/pedidos/${creado.body.id}`).expect(404);
  });

  it('rechaza pedidos de comprador con productos de vendedores distintos y conserva stock', async () => {
    const comprador = request.agent(contexto.app);
    await comprador.post('/registro').send({
      nombreCuenta: 'Comprador de prueba', rol: 'comprador', contrasena: 'Comprador-seguro-2026',
    }).expect(201);
    const respuesta = await comprador.post('/pedidos').send({
      items: [{ productoId: 1, cantidad: 1 }, { productoId: 3, cantidad: 1 }],
    }).expect(400);
    expect(respuesta.body).toEqual({ error: 'Cada pedido debe contener productos de una sola cooperativa' });
    expect(contexto.db.public.many('SELECT id FROM pedidos')).toHaveLength(0);
    expect(contexto.db.public.one('SELECT stock FROM productos WHERE id = 1')).toEqual({ stock: 5 });
  });
});
