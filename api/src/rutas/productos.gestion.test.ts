import { newDb } from 'pg-mem';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { crearApp } from '../app.js';
import { crearHashContrasena } from '../autenticacion.js';
import type { PoolTransaccional } from '../db.js';

function crearBaseProductos() {
  const db = newDb();
  db.public.none(`
    CREATE TABLE cooperativas (id SERIAL PRIMARY KEY, nombre TEXT NOT NULL);
    CREATE TABLE cuentas_cooperativa (cooperativa_id INTEGER PRIMARY KEY REFERENCES cooperativas(id), hash_contrasena TEXT NOT NULL, rol TEXT NOT NULL DEFAULT 'vendedor' CHECK (rol IN ('vendedor', 'comprador')));
    CREATE TABLE productos (id SERIAL PRIMARY KEY, cooperativa_id INTEGER NOT NULL REFERENCES cooperativas(id), nombre TEXT NOT NULL, precio INTEGER NOT NULL, stock INTEGER NOT NULL, tecnica TEXT);
    CREATE TABLE pedidos (id SERIAL PRIMARY KEY, cooperativa_id INTEGER NOT NULL REFERENCES cooperativas(id), comprador_id INTEGER REFERENCES cooperativas(id), estado TEXT NOT NULL);
    CREATE TABLE items_pedido (id SERIAL PRIMARY KEY, pedido_id INTEGER NOT NULL REFERENCES pedidos(id), producto_id INTEGER NOT NULL REFERENCES productos(id), cantidad INTEGER NOT NULL);
    INSERT INTO cooperativas (nombre) VALUES ('Vendedora Uno'), ('Vendedora Dos');
    INSERT INTO productos (cooperativa_id, nombre, precio, stock, tecnica) VALUES (1, 'Quinoa', 2500, 5, 'Cultivo orgánico'), (2, 'Miel ajena', 4000, 3, 'Artesanal');
  `);
  const { Pool } = db.adapters.createPg();
  const pool = new Pool() as unknown as PoolTransaccional;
  return { db, pool, app: crearApp(pool) };
}

describe('gestión de productos de vendedores', () => {
  let contexto: ReturnType<typeof crearBaseProductos>;
  let vendedor: ReturnType<typeof request.agent>;
  let otroVendedor: ReturnType<typeof request.agent>;

  beforeEach(async () => {
    contexto = crearBaseProductos();
    const hash = await crearHashContrasena('Vendedor-seguro-2026');
    await contexto.pool.query('INSERT INTO cuentas_cooperativa (cooperativa_id, hash_contrasena) VALUES ($1, $2), ($3, $2)', [1, hash, 2]);
    vendedor = request.agent(contexto.app);
    otroVendedor = request.agent(contexto.app);
    await vendedor.post('/sesion').send({ cooperativaId: 1, contrasena: 'Vendedor-seguro-2026' }).expect(200);
    await otroVendedor.post('/sesion').send({ cooperativaId: 2, contrasena: 'Vendedor-seguro-2026' }).expect(200);
  });

  it('crea un producto bajo el propietario de la sesión, ignorando IDs de dueño enviados', async () => {
    const respuesta = await vendedor.post('/productos').send({
      nombre: 'Harina nueva', precio: 1800, stock: 12, tecnica: 'Artesanal', cooperativaId: 2,
    }).expect(201);
    expect(respuesta.body).toMatchObject({ id: 3, nombre: 'Harina nueva', precio: 1800, stock: 12 });
    expect(contexto.db.public.one('SELECT cooperativa_id FROM productos WHERE id = 3')).toEqual({ cooperativa_id: 1 });
  });

  it('lista únicamente los productos de la cooperativa autenticada', async () => {
    const productosPropios = await vendedor.get('/productos').expect(200);
    const productosDelOtro = await otroVendedor.get('/productos?cooperativaId=1').expect(200);
    expect(productosPropios.body.map((producto: { nombre: string }) => producto.nombre)).toEqual(['Quinoa']);
    expect(productosDelOtro.body.map((producto: { nombre: string }) => producto.nombre)).toEqual(['Miel ajena']);
    const intentoDeFiltroVendedor = await vendedor.get('/productos?cooperativaId=2&tecnica=Artesanal').expect(200);
    expect(intentoDeFiltroVendedor.body.map((producto: { nombre: string }) => producto.nombre)).toEqual(['Quinoa']);
  });

  it('permite que una cuenta compradora consulte el catálogo de todas las cooperativas', async () => {
    const comprador = request.agent(contexto.app);
    await comprador.post('/registro').send({
      nombreCuenta: 'Compradora', rol: 'comprador', contrasena: 'Compradora-segura-2026',
    }).expect(201);
    const respuesta = await comprador.get('/productos').expect(200);
    expect(respuesta.body.map((producto: { cooperativaId: number }) => producto.cooperativaId)).toEqual([1, 2]);
    const filtrados = await comprador.get('/productos?cooperativaId=2').expect(200);
    expect(filtrados.body.map((producto: { cooperativaId: number }) => producto.cooperativaId)).toEqual([2]);
    await comprador.get('/productos?cooperativaId=0').expect(400);
    const porTecnica = await comprador.get('/productos?tecnica=Cultivo%20org%C3%A1nico').expect(200);
    expect(porTecnica.body.map((producto: { tecnica: string }) => producto.tecnica)).toEqual(['Cultivo orgánico']);
    const combinados = await comprador.get('/productos?cooperativaId=2&tecnica=Artesanal').expect(200);
    expect(combinados.body).toHaveLength(1);
    expect(combinados.body[0]).toMatchObject({ cooperativaId: 2, tecnica: 'Artesanal' });
    await comprador.get('/productos?tecnica=Categoría').expect(400);
    await comprador.get('/productos?tecnica=Cultivo%20org%C3%A1nico&pagina=2').expect(200);
    await comprador.post('/productos').send({ nombre: 'Producto vedado', precio: 1, stock: 1 }).expect(403);
    await comprador.put('/productos/1').send({ nombre: 'Edición vedada', precio: 1, stock: 1 }).expect(403);
  });

  it('filtra la técnica en la base antes de paginar el catálogo comprador', async () => {
    for (let indice = 0; indice < 25; indice += 1) {
      await contexto.pool.query(
        'INSERT INTO productos (cooperativa_id, nombre, precio, stock, tecnica) VALUES ($1, $2, $3, $4, $5)',
        [1, `Cultivo de muestra ${indice}`, 100, 1, 'Cultivo orgánico']
      );
    }
    for (let indice = 0; indice < 21; indice += 1) {
      await contexto.pool.query(
        'INSERT INTO productos (cooperativa_id, nombre, precio, stock, tecnica) VALUES ($1, $2, $3, $4, $5)',
        [2, `Tejido de muestra ${indice}`, 100, 1, 'Tejido en telar']
      );
    }
    const comprador = request.agent(contexto.app);
    await comprador.post('/registro').send({ nombreCuenta: 'Compradora', rol: 'comprador', contrasena: 'Compradora-segura-2026' }).expect(201);

    const paginaDos = await comprador.get('/productos?tecnica=Tejido%20en%20telar&pagina=2').expect(200);
    expect(paginaDos.body).toHaveLength(1);
    expect(paginaDos.body[0]).toMatchObject({ nombre: 'Tejido de muestra 20', tecnica: 'Tejido en telar' });
  });

  it('edita productos propios y devuelve 404 al intentar editar uno ajeno', async () => {
    await vendedor.put('/productos/1?cooperativaId=2').send({ nombre: 'Quinoa actualizada', precio: 2700, stock: 4, tecnica: 'Cultivo orgánico', cooperativaId: 2 }).expect(200);
    const ajeno = await vendedor.put('/productos/2').send({ nombre: 'Robada', precio: 1, stock: 1, tecnica: 'Artesanal' }).expect(404);
    expect(ajeno.body).toEqual({ error: 'Producto no encontrado' });
    expect(contexto.db.public.one('SELECT nombre, cooperativa_id FROM productos WHERE id = 2')).toEqual({ nombre: 'Miel ajena', cooperativa_id: 2 });
    await otroVendedor.put('/productos/1').send({ nombre: 'Robada', precio: 1, stock: 1, tecnica: 'Artesanal' }).expect(404);
  });

  it('valida campos y límites sin ejecutar escrituras inválidas', async () => {
    await vendedor.post('/productos').send({ nombre: 'A', precio: 100, stock: 1, tecnica: 'Artesanal' }).expect(400);
    await vendedor.post('/productos').send({ nombre: 'Producto', precio: 0, stock: 1, tecnica: 'Artesanal' }).expect(400);
    await vendedor.post('/productos').send({ nombre: 'Producto', precio: 100, stock: -1, tecnica: 'Artesanal' }).expect(400);
    await vendedor.post('/productos').send({ nombre: 'x'.repeat(101), precio: 100, stock: 1, tecnica: 'Artesanal' }).expect(400);
    await vendedor.post('/productos').send({ nombre: 'Producto', precio: 2_147_483_648, stock: 1, tecnica: 'Artesanal' }).expect(400);
    await vendedor.post('/productos').send({ nombre: 'Producto', precio: 100, stock: 2_147_483_648, tecnica: 'Artesanal' }).expect(400);
    await vendedor.post('/productos').send({ nombre: 'Producto válido', precio: 100, stock: 1, tecnica: 'Desconocida' }).expect(400);
    await vendedor.put('/productos/abc').send({ nombre: 'Producto', precio: 100, stock: 1, tecnica: 'Artesanal' }).expect(400);
    expect(contexto.db.public.many('SELECT id FROM productos')).toHaveLength(2);
  });

  it('rechaza escrituras sin sesión y devuelve error 500 genérico ante fallo SQL', async () => {
    await request(contexto.app).post('/productos').send({ nombre: 'Producto', precio: 1, stock: 0 }).expect(401);
    contexto.db.public.none('DROP TABLE productos CASCADE');
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const respuesta = await vendedor.get('/productos');
    expect(respuesta.status).toBe(500);
    expect(respuesta.body).toEqual({ error: 'Error interno del servidor' });
    expect(errorSpy).toHaveBeenCalledTimes(1);
    errorSpy.mockRestore();
  });
});
