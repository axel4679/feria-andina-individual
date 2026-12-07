import { Router } from 'express';
import { actualizarProductoControlador, crearObtenerProductosControlador, crearProductoControlador } from '../controladores/productos.controller.js';
import { exigirRolVendedor } from '../autenticacion.js';
import { pool, type EjecutorConsulta } from '../db.js';
import { validarConsultaProductos, validarEntradaProducto, validarIdProducto } from '../validaciones/productos.validaciones.js';

/**
 * Crea el router de productos de Feria Andina.
 * Expone consulta de catálogo y escritura propia protegida por rol vendedor.
 *
 * @param ejecutor - Pool o ejecutor SQL inyectable para pruebas o modo demo.
 */
export function crearProductosRouter(ejecutor: EjecutorConsulta = pool): Router {
  const router = Router();
  router.get('/productos', validarConsultaProductos, crearObtenerProductosControlador(ejecutor));
  router.post('/productos', exigirRolVendedor, validarEntradaProducto, crearProductoControlador(ejecutor));
  router.put('/productos/:id', exigirRolVendedor, validarIdProducto, validarEntradaProducto, actualizarProductoControlador(ejecutor));
  return router;
}

const productosRouter = crearProductosRouter();

export default productosRouter;
