import { pool, type EjecutorConsulta, type ProductoResumen } from '../db.js';
import type { ConsultaProductosValidada } from '../validaciones/productos.validaciones.js';

/** Cantidad fija de productos devueltos por página en el catálogo. */
export const PRODUCTOS_POR_PAGINA = 20;

const CONSULTA_PRODUCTOS_COOPERATIVA = `
  SELECT id, nombre, precio, stock
  FROM productos
  WHERE cooperativa_id = $1
  ORDER BY id ASC
  LIMIT $2 OFFSET $3
`;

/**
 * Obtiene los productos de una cooperativa paginados de a 20 unidades.
 * Selecciona únicamente las columnas requeridas por el frontend mediante SQL parametrizado.
 *
 * @param consulta - Filtro validado con `cooperativaId` y `pagina`.
 * @param ejecutor - Cliente o pool de PostgreSQL compatible con consultas parametrizadas.
 * @returns Lista de productos resumidos pertenecientes a la cooperativa.
 */
export async function listarProductosPorCooperativa(
  consulta: ConsultaProductosValidada,
  ejecutor: EjecutorConsulta = pool
): Promise<ProductoResumen[]> {
  const desplazamiento = (consulta.pagina - 1) * PRODUCTOS_POR_PAGINA;
  const resultado = await ejecutor.query<ProductoResumen>(
    CONSULTA_PRODUCTOS_COOPERATIVA,
    [consulta.cooperativaId, PRODUCTOS_POR_PAGINA, desplazamiento]
  );

  return resultado.rows;
}
