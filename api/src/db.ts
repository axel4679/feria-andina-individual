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
  tecnica: string | null;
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

/**
 * Añade y completa la técnica demostrativa en productos de una base existente.
 * Solo modifica filas sin clasificación; las técnicas ya seleccionadas se conservan.
 */
export async function completarTecnicasProductos(ejecutor: EjecutorConsulta = pool): Promise<void> {
  await ejecutor.query('ALTER TABLE productos ADD COLUMN IF NOT EXISTS tecnica TEXT');
  await ejecutor.query(
    `UPDATE productos
     SET tecnica = CASE
       WHEN LOWER(nombre) LIKE $1 OR LOWER(nombre) LIKE $2 THEN $3
       WHEN LOWER(nombre) LIKE $4 OR LOWER(nombre) LIKE $5 THEN $6
       ELSE $7
     END
     WHERE tecnica IS NULL`,
    ['%tejid%', '%telar%', 'Tejido en telar', '%orgánic%', '%organic%', 'Cultivo orgánico', 'Artesanal']
  );
}
