import { Router } from 'express';
import { crearObtenerProductosControlador } from '../controladores/productos.controller.js';
import { pool, type EjecutorConsulta } from '../db.js';
import { validarConsultaProductos } from '../validaciones/productos.validaciones.js';

/**
 * Crea el router de productos de Feria Andina.
 * Expone `GET /productos` con validación previa de parámetros de consulta.
 *
 * @param ejecutor - Pool o ejecutor SQL inyectable para pruebas o modo demo.
 */
export function crearProductosRouter(ejecutor: EjecutorConsulta = pool): Router {
  const router = Router();
  router.get('/productos', validarConsultaProductos, crearObtenerProductosControlador(ejecutor));
  return router;
}

const productosRouter = crearProductosRouter();

export default productosRouter;
