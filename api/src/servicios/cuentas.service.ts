import { crearHashContrasena } from '../autenticacion.js';
import { pool, type PoolTransaccional } from '../db.js';
import type { RegistroCuentaValidado } from '../validaciones/cuentas.validaciones.js';

interface FilaCuentaCreada {
  id: number;
}

export async function registrarCuenta(
  registro: RegistroCuentaValidado,
  poolDb: PoolTransaccional = pool
): Promise<{ cooperativaId: number; rol: 'vendedor' | 'comprador' }> {
  const hashContrasena = await crearHashContrasena(registro.contrasena);
  const cliente = await poolDb.connect();

  try {
    await cliente.query('BEGIN');
    const cooperativa = await cliente.query<FilaCuentaCreada>(
      'INSERT INTO cooperativas (nombre) VALUES ($1) RETURNING id',
      [registro.nombreCuenta]
    );
    const cooperativaId = cooperativa.rows[0].id;
    await cliente.query(
      'INSERT INTO cuentas_cooperativa (cooperativa_id, hash_contrasena, rol) VALUES ($1, $2, $3)',
      [cooperativaId, hashContrasena, registro.rol]
    );
    await cliente.query('COMMIT');
    return { cooperativaId, rol: registro.rol };
  } catch (error) {
    try {
      await cliente.query('ROLLBACK');
    } catch {
      // Se conserva el error original si también falla la reversión.
    }
    throw error;
  } finally {
    cliente.release();
  }
}
