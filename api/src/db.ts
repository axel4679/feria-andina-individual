import { Pool, type QueryResultRow } from 'pg';

/**
 * Representa los datos públicos de un producto necesarios para el catálogo del frontend.
 */
export interface ProductoResumen {
  id: number;
  cooperativaId: number;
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
    parametros?: readonly unknown[]
  ): Promise<{ rows: T[] }>;
}

/**
 * Cliente individual obtenido desde un pool para ejecutar transacciones SQL.
 */
export interface ClienteTransaccional extends EjecutorConsulta {
  release(): void;
}

/**
 * Pool capaz de abrir conexiones transaccionales (`BEGIN`/`COMMIT`/`ROLLBACK`).
 */
export interface PoolTransaccional extends EjecutorConsulta {
  connect(): Promise<ClienteTransaccional>;
}

/**
 * Pool de conexiones a PostgreSQL configurado mediante variables de entorno estándar de `pg`.
 */
export const pool: PoolTransaccional = new Pool();
