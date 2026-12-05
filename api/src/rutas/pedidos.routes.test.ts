import { newDb } from 'pg-mem';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { crearApp } from '../app.js';
import type { PoolTransaccional } from '../db.js';

function crearBaseDePrueba() {
  const db = newDb();

  db.public.none(`
    CREATE TABLE cooperativas (
      id SERIAL PRIMARY KEY,
      nombre TEXT NOT NULL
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
  let contexto: ReturnType<typeof crearBaseDePrueba>;

  beforeEach(() => {
    contexto = crearBaseDePrueba();
  });

  it('crea un pedido válido (201), guarda en estado pendiente y descuenta el stock hasta el límite 0', async () => {
    const respuesta = await request(contexto.app)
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
    const sinItems = await request(contexto.app)
      .post('/pedidos')
      .send({ cooperativaId: 1, items: [] });

    expect(sinItems.status).toBe(400);
    expect(sinItems.body).toEqual({ error: 'El pedido debe incluir al menos un ítem' });

    const cantidadCero = await request(contexto.app)
      .post('/pedidos')
      .send({ cooperativaId: 1, items: [{ productoId: 1, cantidad: 0 }] });

    expect(cantidadCero.status).toBe(400);
    expect(cantidadCero.body).toEqual({
      error: 'Cada ítem debe tener productoId y cantidad enteros positivos',
    });
  });

  it('devuelve 400 cuando se intenta incluir un producto de otra cooperativa', async () => {
    const respuesta = await request(contexto.app)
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

  it('devuelve 404 cuando la cooperativa o un producto no existe', async () => {
    const coopInexistente = await request(contexto.app)
      .post('/pedidos')
      .send({ cooperativaId: 99, items: [{ productoId: 1, cantidad: 1 }] });

    expect(coopInexistente.status).toBe(404);

    const productoInexistente = await request(contexto.app)
      .post('/pedidos')
      .send({ cooperativaId: 1, items: [{ productoId: 99, cantidad: 1 }] });

    expect(productoInexistente.status).toBe(404);
  });

  it('devuelve 409 cuando falta stock acumulado entre ítems repetidos y revierte la transacción', async () => {
    const respuesta = await request(contexto.app)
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

  it('lista los pedidos de una cooperativa con sus ítems en GET /pedidos y valida cooperativaId', async () => {
    await request(contexto.app)
      .post('/pedidos')
      .send({ cooperativaId: 1, items: [{ productoId: 1, cantidad: 2 }] });

    const listado = await request(contexto.app).get('/pedidos?cooperativaId=1');
    expect(listado.status).toBe(200);
    expect(listado.body).toEqual([
      {
        id: 1,
        cooperativaId: 1,
        estado: 'pendiente',
        items: [{ productoId: 1, nombre: 'Quinoa orgánica', precio: 2500, cantidad: 2 }],
      },
    ]);

    const invalido = await request(contexto.app).get('/pedidos?cooperativaId=0');
    expect(invalido.status).toBe(400);
    expect(invalido.body).toEqual({ error: 'cooperativaId debe ser un entero positivo' });
  });

  it('obtiene un pedido por ID en GET /pedidos/:id y maneja 400 y 404', async () => {
    await request(contexto.app)
      .post('/pedidos')
      .send({ cooperativaId: 1, items: [{ productoId: 2, cantidad: 1 }] });

    const encontrado = await request(contexto.app).get('/pedidos/1?cooperativaId=1');
    expect(encontrado.status).toBe(200);
    expect(encontrado.body).toEqual({
      id: 1,
      cooperativaId: 1,
      estado: 'pendiente',
      items: [{ productoId: 2, nombre: 'Miel de monte', precio: 3800, cantidad: 1 }],
    });

    const idInvalido = await request(contexto.app).get('/pedidos/abc?cooperativaId=1');
    expect(idInvalido.status).toBe(400);
    expect(idInvalido.body).toEqual({ error: 'id inválido' });

    const cooperativaAjena = await request(contexto.app).get('/pedidos/1?cooperativaId=2');
    expect(cooperativaAjena.status).toBe(404);

    const sinCooperativa = await request(contexto.app).get('/pedidos/1');
    expect(sinCooperativa.status).toBe(400);
    expect(sinCooperativa.body).toEqual({ error: 'cooperativaId debe ser un entero positivo' });

    const noExiste = await request(contexto.app).get('/pedidos/999?cooperativaId=1');
    expect(noExiste.status).toBe(404);
    expect(noExiste.body).toEqual({ error: 'Pedido no encontrado' });
  });

  it('marca un pedido como preparado en PATCH /pedidos/:id/estado (idempotente) y rechaza pendiente', async () => {
    await request(contexto.app)
      .post('/pedidos')
      .send({ cooperativaId: 1, items: [{ productoId: 1, cantidad: 1 }] });

    const cooperativaAjena = await request(contexto.app)
      .patch('/pedidos/1/estado?cooperativaId=2')
      .send({ estado: 'preparado' });
    expect(cooperativaAjena.status).toBe(404);
    expect(contexto.db.public.one('SELECT estado FROM pedidos WHERE id = 1')).toEqual({
      estado: 'pendiente',
    });

    const preparado = await request(contexto.app)
      .patch('/pedidos/1/estado?cooperativaId=1')
      .send({ estado: 'preparado' });

    expect(preparado.status).toBe(200);
    expect(preparado.body.estado).toBe('preparado');

    const repetido = await request(contexto.app)
      .patch('/pedidos/1/estado?cooperativaId=1')
      .send({ estado: 'preparado' });
    expect(repetido.status).toBe(200);
    expect(repetido.body.estado).toBe('preparado');

    const volverPendiente = await request(contexto.app)
      .patch('/pedidos/1/estado?cooperativaId=1')
      .send({ estado: 'pendiente' });
    expect(volverPendiente.status).toBe(400);

    const sinCooperativa = await request(contexto.app)
      .patch('/pedidos/1/estado')
      .send({ estado: 'preparado' });
    expect(sinCooperativa.status).toBe(400);

    const noExiste = await request(contexto.app)
      .patch('/pedidos/999/estado?cooperativaId=1')
      .send({ estado: 'preparado' });
    expect(noExiste.status).toBe(404);
  });
});
