import express, { type NextFunction, type Request, type Response } from 'express';
import { pool, type PoolTransaccional } from './db.js';
import { crearPedidosRouter } from './rutas/pedidos.routes.js';
import { crearProductosRouter } from './rutas/productos.routes.js';
import { crearSesionRouter, protegerRuta } from './autenticacion.js';
import { crearCuentasRouter } from './rutas/cuentas.routes.js';

/**
 * Crea y configura la aplicación Express de la API de Feria Andina.
 * Incluye parseo JSON, rutas de catálogo y pedidos, y manejo centralizado de errores 500.
 *
 * @param poolDb - Pool transaccional inyectable para pruebas de integración o modo demo.
 */
export function crearApp(poolDb: PoolTransaccional = pool) {
  const app = express();

  app.use(express.json());
  app.use(crearCuentasRouter(poolDb));
  app.use(crearSesionRouter(poolDb));
  app.use('/productos', protegerRuta);
  app.use('/pedidos', protegerRuta);
  app.use(crearProductosRouter(poolDb));
  app.use(crearPedidosRouter(poolDb));

  app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Error interno en la API:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  });

  return app;
}

const app = crearApp();

export default app;
