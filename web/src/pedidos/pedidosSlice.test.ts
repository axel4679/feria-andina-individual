import { describe, expect, it } from 'vitest';
import { obtenerPedidosCooperativa, pedidosReducer } from './pedidosSlice';

describe('pedidosReducer · aislamiento entre cooperativas', () => {
  it('limpia el listado al cambiar y descarta la respuesta atrasada de otra cooperativa', () => {
    const pedidoCooperativaUno = {
      id: 1,
      cooperativaId: 1,
      estado: 'pendiente',
      items: [],
    };
    const pedidoCooperativaDos = {
      id: 2,
      cooperativaId: 2,
      estado: 'pendiente',
      items: [],
    };

    const estadoConPedidosAnteriores = pedidosReducer(
      undefined,
      obtenerPedidosCooperativa.fulfilled([pedidoCooperativaUno], 'consulta-1', 1)
    );
    const estadoCargandoNuevaCooperativa = pedidosReducer(
      estadoConPedidosAnteriores,
      obtenerPedidosCooperativa.pending('consulta-2', 2)
    );

    expect(estadoCargandoNuevaCooperativa.pedidos).toEqual([]);

    const estadoTrasRespuestaAtrasada = pedidosReducer(
      estadoCargandoNuevaCooperativa,
      obtenerPedidosCooperativa.fulfilled([pedidoCooperativaUno], 'consulta-1', 1)
    );
    expect(estadoTrasRespuestaAtrasada.pedidos).toEqual([]);

    const estadoTrasRespuestaActual = pedidosReducer(
      estadoTrasRespuestaAtrasada,
      obtenerPedidosCooperativa.fulfilled([pedidoCooperativaDos], 'consulta-2', 2)
    );
    expect(estadoTrasRespuestaActual.pedidos).toEqual([pedidoCooperativaDos]);
  });
});
