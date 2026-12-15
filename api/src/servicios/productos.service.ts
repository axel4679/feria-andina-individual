import { pool, type EjecutorConsulta, type ProductoResumen } from '../db.js';
import type { ConsultaProductosValidada } from '../validaciones/productos.validaciones.js';
import type { EntradaProductoValidada } from '../validaciones/productos.validaciones.js';

/** Cantidad fija de productos devueltos por página en el catálogo. */
export const PRODUCTOS_POR_PAGINA = 20;

const CONSULTA_PRODUCTOS_COOPERATIVA = `
  SELECT id, cooperativa_id AS "cooperativaId", nombre, precio, stock, tecnica
  FROM productos
  WHERE cooperativa_id = $1
  ORDER BY id ASC
  LIMIT $2 OFFSET $3
`;
const CONSULTA_CATALOGO_COMPLETO = `
  SELECT id, cooperativa_id AS "cooperativaId", nombre, precio, stock, tecnica
  FROM productos
  ORDER BY id ASC
  LIMIT $1 OFFSET $2
`;
const CONSULTA_CATALOGO_COOPERATIVA_SELECCIONADA = `
  SELECT id, cooperativa_id AS "cooperativaId", nombre, precio, stock, tecnica
  FROM productos
  WHERE cooperativa_id = $1
  ORDER BY id ASC
  LIMIT $2 OFFSET $3
`;
const CONSULTA_CATALOGO_TECNICA = `
  SELECT id, cooperativa_id AS "cooperativaId", nombre, precio, stock, tecnica
  FROM productos
  WHERE tecnica = $1
  ORDER BY id ASC
  LIMIT $2 OFFSET $3
`;
const CONSULTA_CATALOGO_COOPERATIVA_TECNICA = `
  SELECT id, cooperativa_id AS "cooperativaId", nombre, precio, stock, tecnica
  FROM productos
  WHERE cooperativa_id = $1 AND tecnica = $2
  ORDER BY id ASC
  LIMIT $3 OFFSET $4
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
  const resultado = consulta.rol === 'comprador'
    ? consulta.cooperativaFiltroId !== undefined && consulta.tecnicaFiltro !== undefined
      ? await ejecutor.query<ProductoResumen>(CONSULTA_CATALOGO_COOPERATIVA_TECNICA, [consulta.cooperativaFiltroId, consulta.tecnicaFiltro, PRODUCTOS_POR_PAGINA, desplazamiento])
      : consulta.cooperativaFiltroId !== undefined
        ? await ejecutor.query<ProductoResumen>(CONSULTA_CATALOGO_COOPERATIVA_SELECCIONADA, [consulta.cooperativaFiltroId, PRODUCTOS_POR_PAGINA, desplazamiento])
        : consulta.tecnicaFiltro !== undefined
          ? await ejecutor.query<ProductoResumen>(CONSULTA_CATALOGO_TECNICA, [consulta.tecnicaFiltro, PRODUCTOS_POR_PAGINA, desplazamiento])
          : await ejecutor.query<ProductoResumen>(CONSULTA_CATALOGO_COMPLETO, [PRODUCTOS_POR_PAGINA, desplazamiento])
    : await ejecutor.query<ProductoResumen>(CONSULTA_PRODUCTOS_COOPERATIVA, [consulta.cooperativaId, PRODUCTOS_POR_PAGINA, desplazamiento]);

  return resultado.rows;
}

export async function crearProductoVendedor(
  entrada: EntradaProductoValidada,
  cooperativaId: number,
  ejecutor: EjecutorConsulta = pool
): Promise<ProductoResumen> {
  const resultado = await ejecutor.query<ProductoResumen>(
    'INSERT INTO productos (cooperativa_id, nombre, precio, stock, tecnica) VALUES ($1, $2, $3, $4, $5) RETURNING id, cooperativa_id AS "cooperativaId", nombre, precio, stock, tecnica',
    [cooperativaId, entrada.nombre, entrada.precio, entrada.stock, entrada.tecnica]
  );
  return resultado.rows[0];
}

export async function actualizarProductoVendedor(
  id: number,
  entrada: EntradaProductoValidada,
  cooperativaId: number,
  ejecutor: EjecutorConsulta = pool
): Promise<ProductoResumen | null> {
  const resultado = await ejecutor.query<ProductoResumen>(
    'UPDATE productos SET nombre = $1, precio = $2, stock = $3, tecnica = $4 WHERE id = $5 AND cooperativa_id = $6 RETURNING id, cooperativa_id AS "cooperativaId", nombre, precio, stock, tecnica',
    [entrada.nombre, entrada.precio, entrada.stock, entrada.tecnica, id, cooperativaId]
  );
  return resultado.rows[0] ?? null;
}
