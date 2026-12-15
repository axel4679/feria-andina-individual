/**
 * Representa un producto resumido devuelto por el endpoint `GET /productos`.
 */
export interface ProductoCatalogo {
  id: number;
  cooperativaId: number;
  nombre: string;
  precio: number;
  stock: number;
  tecnica?: TecnicaCatalogo | null;
}

export const TECNICAS_CATALOGO = ['Artesanal', 'Tejido en telar', 'Cultivo orgánico'] as const;
export type TecnicaCatalogo = (typeof TECNICAS_CATALOGO)[number];

/**
 * Parámetros de consulta para cargar una página del catálogo de una cooperativa.
 */
export interface ParametrosCatalogo {
  cooperativaId: number;
  pagina?: number;
  filtroCooperativaId?: number;
  filtroTecnica?: TecnicaCatalogo;
}
