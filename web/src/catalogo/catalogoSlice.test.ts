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

  it('descarta una respuesta atrasada cuando cambia la técnica seleccionada', () => {
    const productoArtesanal = { id: 1, cooperativaId: 1, nombre: 'Miel', precio: 10, stock: 1, tecnica: 'Artesanal' as const };
    const productoTelar = { id: 2, cooperativaId: 1, nombre: 'Tejido', precio: 20, stock: 1, tecnica: 'Tejido en telar' as const };
    const filtros = { cooperativaId: 1, pagina: 1 };
    const cargando = catalogoReducer(undefined, obtenerProductos.pending('telar', { ...filtros, filtroTecnica: 'Tejido en telar' }));
    const atrasada = catalogoReducer(cargando, obtenerProductos.fulfilled([productoArtesanal], 'artesanal', { ...filtros, filtroTecnica: 'Artesanal' }));
    expect(atrasada.productos).toEqual([]);
    const actual = catalogoReducer(atrasada, obtenerProductos.fulfilled([productoTelar], 'telar', { ...filtros, filtroTecnica: 'Tejido en telar' }));
    expect(actual.productos).toEqual([productoTelar]);
  });
});
