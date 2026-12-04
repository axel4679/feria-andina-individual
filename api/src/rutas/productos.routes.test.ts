import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockQuery = vi.fn();

vi.mock('../db.js', () => ({
  pool: {
    query: mockQuery,
  },
}));

const { default: app } = await import('../app.js');

describe('GET /productos', () => {
  beforeEach(() => {
    mockQuery.mockReset();
  });

  it('devuelve 200 con los productos de la cooperativa usando SQL parametrizado y límite 20', async () => {
    const productosMock = [
      { id: 1, nombre: 'Quinoa orgánica 500g', precio: 2500, stock: 12 },
      { id: 2, nombre: 'Miel de monte 450g', precio: 3800, stock: 0 },
    ];
    mockQuery.mockResolvedValueOnce({ rows: productosMock });

    const respuesta = await request(app).get('/productos?cooperativaId=3');

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual(productosMock);
    expect(mockQuery).toHaveBeenCalledTimes(1);

    const [sql, parametros] = mockQuery.mock.calls[0] as [string, unknown[]];
    expect(sql).toContain('SELECT id, nombre, precio, stock');
    expect(sql).not.toContain('*');
    expect(sql).toContain('$1');
    expect(sql).toContain('$2');
    expect(sql).toContain('$3');
    expect(parametros).toEqual([3, 20, 0]);
  });

  it('calcula el desplazamiento para páginas posteriores', async () => {
    mockQuery.mockResolvedValueOnce({ rows: [] });

    const respuesta = await request(app).get('/productos?cooperativaId=4&pagina=3');

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual([]);
    expect(mockQuery).toHaveBeenCalledWith(expect.any(String), [4, 20, 40]);
  });

  it('devuelve 400 cuando falta cooperativaId', async () => {
    const respuesta = await request(app).get('/productos');

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({ error: 'cooperativaId debe ser un entero positivo' });
    expect(mockQuery).not.toHaveBeenCalled();
  });

  it('devuelve 400 cuando cooperativaId es inválido', async () => {
    const respuesta = await request(app).get('/productos?cooperativaId=abc');

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({ error: 'cooperativaId debe ser un entero positivo' });
    expect(mockQuery).not.toHaveBeenCalled();
  });

  it('devuelve 400 cuando pagina es cero o negativa', async () => {
    const respuesta = await request(app).get('/productos?cooperativaId=1&pagina=0');

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({ error: 'pagina debe ser un entero positivo' });
    expect(mockQuery).not.toHaveBeenCalled();
  });

  it('devuelve 500 genérico sin exponer detalles internos si falla la base de datos', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    mockQuery.mockRejectedValueOnce(new Error('detalle sensible de conexión a postgres'));

    const respuesta = await request(app).get('/productos?cooperativaId=1');

    expect(respuesta.status).toBe(500);
    expect(respuesta.body).toEqual({ error: 'Error interno del servidor' });
    expect(JSON.stringify(respuesta.body)).not.toContain('postgres');
    expect(errorSpy).toHaveBeenCalledTimes(1);

    errorSpy.mockRestore();
  });

  it('rechaza con 400 parámetros que desbordan entero de 32 bits en PostgreSQL (A10:2025)', async () => {
    const respuestaIdGrande = await request(app).get('/productos?cooperativaId=9999999999');
    expect(respuestaIdGrande.status).toBe(400);
    expect(respuestaIdGrande.body).toEqual({
      error: 'cooperativaId debe ser un entero positivo',
    });

    const respuestaPaginaGrande = await request(app).get(
      '/productos?cooperativaId=1&pagina=999999999'
    );
    expect(respuestaPaginaGrande.status).toBe(400);
    expect(respuestaPaginaGrande.body).toEqual({
      error: 'pagina debe ser un entero positivo',
    });

    expect(mockQuery).not.toHaveBeenCalled();
  });
});
