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
});
