import { Pool, type QueryResultRow } from 'pg';

/**
 * Representa los datos públicos de un producto necesarios para el catálogo del frontend.
 */
export interface ProductoResumen {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
}

/**
 * Interfaz mínima de ejecución de consultas parametrizadas para desacoplar la base en tests.
 */
export interface EjecutorConsulta {
  query<T extends QueryResultRow>(
    texto: string,
    parametros: readonly unknown[]
  ): Promise<{ rows: T[] }>;
}

/**
 * Pool de conexiones a PostgreSQL configurado mediante variables de entorno estándar de `pg`.
 */
export const pool = new Pool();
