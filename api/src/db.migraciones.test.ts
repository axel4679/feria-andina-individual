import { newDb } from 'pg-mem';
import { describe, expect, it } from 'vitest';
import { completarTecnicasProductos, type EjecutorConsulta } from './db.js';

describe('completarTecnicasProductos', () => {
  it('asigna una técnica demostrativa a productos existentes sin reemplazar las ya definidas', async () => {
    const db = newDb();
    db.public.none(`
      CREATE TABLE productos (id SERIAL PRIMARY KEY, nombre TEXT NOT NULL, tecnica TEXT);
      INSERT INTO productos (nombre, tecnica) VALUES
        ('Tejido de llama', NULL),
        ('Quinoa orgánica', NULL),
        ('Harina de maíz', NULL),
        ('Producto clasificado', 'Tejido en telar');
    `);
    const { Pool } = db.adapters.createPg();
    const ejecutor = new Pool() as unknown as EjecutorConsulta;

    await completarTecnicasProductos(ejecutor);

    expect(db.public.many('SELECT nombre, tecnica FROM productos ORDER BY id')).toEqual([
      { nombre: 'Tejido de llama', tecnica: 'Tejido en telar' },
      { nombre: 'Quinoa orgánica', tecnica: 'Cultivo orgánico' },
      { nombre: 'Harina de maíz', tecnica: 'Artesanal' },
      { nombre: 'Producto clasificado', tecnica: 'Tejido en telar' },
    ]);
  });
});
