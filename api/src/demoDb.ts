import { newDb } from 'pg-mem';
import type { PoolTransaccional } from './db.js';

/**
 * Inicializa una base PostgreSQL en memoria (`pg-mem`) precargada con cooperativas
 * y productos de ejemplo para ejecutar la demo del MVP sin servidor externo.
 *
 * @returns Pool transaccional listo para `GET /productos` y `POST /pedidos`.
 */
export function crearPoolDemo(): PoolTransaccional {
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

    INSERT INTO cooperativas (nombre) VALUES
      ('Cooperativa Quebrada'),
      ('Cooperativa Puna'),
      ('Cooperativa Valles');

    INSERT INTO productos (cooperativa_id, nombre, precio, stock) VALUES
      (1, 'Quinoa orgánica 500g', 2500, 8),
      (1, 'Miel de monte 450g', 3800, 3),
      (1, 'Papa andina morada 1kg', 1800, 0),
      (1, 'Harina de maíz capia 1kg', 2100, 15),
      (2, 'Charqui artesanal 250g', 5400, 4),
      (2, 'Queso de cabra estacionado', 4900, 6),
      (2, 'Tejido de llama artesanal', 18500, 0),
      (3, 'Dulce de cayote 500g', 3200, 10),
      (3, 'Nuez confitada artesanal 200g', 2900, 5);
  `);

  const { Pool } = db.adapters.createPg();
  return new Pool() as unknown as PoolTransaccional;
}
