import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { crearHashContrasena } from '../autenticacion.js';

const mockQuery = vi.fn();

vi.mock('../db.js', () => ({
  pool: {
    query: mockQuery,
  },
}));

const { default: app } = await import('../app.js');
let agente: ReturnType<typeof request.agent>;

describe('GET /productos', () => {
  beforeEach(async () => {
    mockQuery.mockReset();
    const hash = await crearHashContrasena('clave-prueba');
    mockQuery.mockResolvedValueOnce({ rows: [{ cooperativa_id: 3, hash_contrasena: hash, rol: 'vendedor' }] });
    agente = request.agent(app);
    await agente.post('/sesion').send({ cooperativaId: 3, contrasena: 'clave-prueba' }).expect(200);
    mockQuery.mockReset();
  });

  it('devuelve 200 con los productos de la cooperativa usando SQL parametrizado y límite 20', async () => {
    const productosMock = [
      { id: 1, nombre: 'Quinoa orgánica 500g', precio: 2500, stock: 12 },
      { id: 2, nombre: 'Miel de monte 450g', precio: 3800, stock: 0 },
    ];
    mockQuery.mockResolvedValueOnce({ rows: productosMock });

    const respuesta = await agente.get('/productos?cooperativaId=3');

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual(productosMock);
    expect(mockQuery).toHaveBeenCalledTimes(1);

    const [sql, parametros] = mockQuery.mock.calls[0] as [string, unknown[]];
    expect(sql).toContain('SELECT id, cooperativa_id AS "cooperativaId", nombre, precio, stock, tecnica');
    expect(sql).not.toContain('*');
    expect(sql).toContain('$1');
    expect(sql).toContain('$2');
    expect(sql).toContain('$3');
    expect(parametros).toEqual([3, 20, 0]);
  });

  it('calcula el desplazamiento para páginas posteriores', async () => {
    mockQuery.mockResolvedValueOnce({ rows: [] });

    const respuesta = await agente.get('/productos?cooperativaId=4&pagina=3');

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual([]);
    expect(mockQuery).toHaveBeenCalledWith(expect.any(String), [3, 20, 40]);
  });

  it('ignora el cooperativaId del cliente y usa la cooperativa de la sesión', async () => {
    mockQuery.mockResolvedValueOnce({ rows: [] });
    const respuesta = await agente.get('/productos?cooperativaId=99&tecnica=Artesanal');
    expect(respuesta.status).toBe(200);
    const [, parametros] = mockQuery.mock.calls[0] as [string, unknown[]];
    expect(parametros).toEqual([3, 20, 0]);
  });

  it('devuelve 400 cuando pagina es cero o negativa', async () => {
    const respuesta = await agente.get('/productos?pagina=0');

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({ error: 'pagina debe ser un entero positivo' });
    expect(mockQuery).not.toHaveBeenCalled();
  });

  it('devuelve 500 genérico sin exponer detalles internos si falla la base de datos', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    mockQuery.mockRejectedValueOnce(new Error('detalle sensible de conexión a postgres'));

    const respuesta = await agente.get('/productos');

    expect(respuesta.status).toBe(500);
    expect(respuesta.body).toEqual({ error: 'Error interno del servidor' });
    expect(JSON.stringify(respuesta.body)).not.toContain('postgres');
    expect(errorSpy).toHaveBeenCalledTimes(1);

    errorSpy.mockRestore();
  });

  it('rechaza con 400 parámetros que desbordan entero de 32 bits en PostgreSQL (A10:2025)', async () => {
    const respuestaIdGrande = await agente.get('/productos?pagina=9999999999');
    expect(respuestaIdGrande.status).toBe(400);
    expect(respuestaIdGrande.body).toEqual({
      error: 'pagina debe ser un entero positivo',
    });

    const respuestaPaginaGrande = await agente.get(
      '/productos?pagina=999999999'
    );
    expect(respuestaPaginaGrande.status).toBe(400);
    expect(respuestaPaginaGrande.body).toEqual({
      error: 'pagina debe ser un entero positivo',
    });

    expect(mockQuery).not.toHaveBeenCalled();
  });
});
