import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { crearStore } from '../store';
import { ListaPedidos } from './ListaPedidos';

describe('ListaPedidos', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('muestra los pedidos de la cooperativa y permite marcar uno pendiente como preparado', async () => {
    const pedidoPendiente = {
      id: 7,
      cooperativaId: 1,
      estado: 'pendiente',
      items: [{ productoId: 1, nombre: 'Quinoa orgánica 500g', precio: 2500, cantidad: 2 }],
    };
    const pedidoPreparado = { ...pedidoPendiente, estado: 'preparado' };

    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify([pedidoPendiente]), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(pedidoPreparado), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      );

    render(
      <Provider store={crearStore()}>
        <ListaPedidos cooperativaId={1} />
      </Provider>
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Pedido #7' })).toBeInTheDocument();
    });

    expect(screen.getByText('pendiente')).toBeInTheDocument();
    expect(screen.getByText('Total: $5.000')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Marcar como preparado' }));

    await waitFor(() => {
      expect(screen.getByText('preparado')).toBeInTheDocument();
    });

    expect(
      screen.queryByRole('button', { name: 'Marcar como preparado' })
    ).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith('/pedidos/7/estado?cooperativaId=1', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ estado: 'preparado' }),
    });
  });
});
