import { describe, expect, it } from 'vitest';
import { catalogoReducer, obtenerProductos } from './catalogoSlice';

describe('catalogoReducer · aislamiento entre consultas', () => {
  it('limpia productos anteriores y descarta una respuesta atrasada de otra cooperativa', () => {
    const productoCooperativaUno = {
      id: 1,
      cooperativaId: 1,
      nombre: 'Quinoa',
      precio: 2500,
      stock: 5,
    };
    const productoCooperativaDos = {
      id: 2,
      cooperativaId: 2,
      nombre: 'Papa andina',
      precio: 1800,
      stock: 8,
    };

    const estadoConProductosAnteriores = catalogoReducer(
      undefined,
      obtenerProductos.fulfilled([productoCooperativaUno], 'consulta-1', {
        cooperativaId: 1,
        pagina: 1,
      })
    );
    const estadoCargandoNuevaCooperativa = catalogoReducer(
      estadoConProductosAnteriores,
      obtenerProductos.pending('consulta-2', { cooperativaId: 2, pagina: 1 })
    );

    expect(estadoCargandoNuevaCooperativa.productos).toEqual([]);

    const estadoTrasRespuestaAtrasada = catalogoReducer(
      estadoCargandoNuevaCooperativa,
      obtenerProductos.fulfilled([productoCooperativaUno], 'consulta-1', {
        cooperativaId: 1,
        pagina: 1,
      })
    );
    expect(estadoTrasRespuestaAtrasada.productos).toEqual([]);

    const estadoTrasRespuestaActual = catalogoReducer(
      estadoTrasRespuestaAtrasada,
      obtenerProductos.fulfilled([productoCooperativaDos], 'consulta-2', {
        cooperativaId: 2,
        pagina: 1,
      })
    );
    expect(estadoTrasRespuestaActual.productos).toEqual([productoCooperativaDos]);
  });
});
