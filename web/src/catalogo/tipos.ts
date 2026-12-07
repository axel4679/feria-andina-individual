/**
 * Representa un producto resumido devuelto por el endpoint `GET /productos`.
 */
export interface ProductoCatalogo {
  id: number;
  cooperativaId: number;
  nombre: string;
  precio: number;
  stock: number;
}

/**
 * Parámetros de consulta para cargar una página del catálogo de una cooperativa.
 */
export interface ParametrosCatalogo {
  cooperativaId: number;
  pagina?: number;
  filtroCooperativaId?: number;
}
