import { Router } from 'express';
import { obtenerProductos } from '../controladores/productos.controller.js';
import { validarConsultaProductos } from '../validaciones/productos.validaciones.js';

/**
 * Router de productos de Feria Andina.
 * Expone `GET /productos` con validación previa de parámetros de consulta.
 */
const productosRouter = Router();

productosRouter.get('/productos', validarConsultaProductos, obtenerProductos);

export default productosRouter;
