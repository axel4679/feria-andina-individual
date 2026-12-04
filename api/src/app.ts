import express, { type NextFunction, type Request, type Response } from 'express';
import productosRouter from './rutas/productos.routes.js';

/**
 * Crea y configura la aplicación Express de la API de Feria Andina.
 * Incluye parseo JSON, rutas del catálogo y manejo centralizado de errores 500.
 */
export function crearApp() {
  const app = express();

  app.use(express.json());
  app.use(productosRouter);

  app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Error interno en la API:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  });

  return app;
}

const app = crearApp();

export default app;
