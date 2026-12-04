import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { crearStore } from './store';

function responderJson(cuerpo: unknown, status = 200): Response {
  return new Response(JSON.stringify(cuerpo), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('App · Flujo completo MVP Feria Andina', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('permite agregar productos, confirmar un pedido (201), ver el pedido listado y actualizar el stock', async () => {
    let stockQuinoa = 8;
    const pedidosCreados: Array<{
      id: number;
      cooperativaId: number;
      estado: string;
      items: Array<{ productoId: number; nombre: string; precio: number; cantidad: number }>;
    }> = [];

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input.toString();

      if (url.startsWith('/productos')) {
        return responderJson([
          { id: 1, nombre: 'Quinoa orgánica 500g', precio: 2500, stock: stockQuinoa },
          { id: 3, nombre: 'Papa andina morada 1kg', precio: 1800, stock: 0 },
        ]);
      }

      if (url.startsWith('/pedidos?')) {
        return responderJson(pedidosCreados);
      }

      if (url === '/pedidos' && init?.method === 'POST') {
        stockQuinoa -= 1;
        pedidosCreados.unshift({
          id: 1,
          cooperativaId: 1,
          estado: 'pendiente',
          items: [{ productoId: 1, nombre: 'Quinoa orgánica 500g', precio: 2500, cantidad: 1 }],
        });
        return responderJson({ id: 1 }, 201);
      }

      return responderJson({ error: 'Ruta no simulada' }, 404);
    });

    render(
      <Provider store={crearStore()}>
        <App />
      </Provider>
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Quinoa orgánica 500g' })).toBeInTheDocument();
    });

    expect(screen.getByText('Sin stock')).toBeInTheDocument();

    const botonesAgregar = screen.getAllByRole('button', { name: 'Agregar al carrito' });
    fireEvent.click(botonesAgregar[0]);

    expect(screen.getByText('$2.500 × 1')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Confirmar pedido' }));

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(
        'Pedido #1 creado en estado pendiente. Stock actualizado.'
      );
    });

    await waitFor(() => {
      expect(screen.getByText('Stock: 7')).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Pedido #1' })).toBeInTheDocument();
    });

    expect(fetchMock).toHaveBeenCalledWith('/pedidos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        cooperativaId: 1,
        items: [{ productoId: 1, cantidad: 1 }],
      }),
    });
  });

  it('muestra el error 409 cuando el backend rechaza por stock insuficiente', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input.toString();

      if (url.startsWith('/productos')) {
        return responderJson([
          { id: 2, nombre: 'Miel de monte 450g', precio: 3800, stock: 1 },
        ]);
      }

      if (url.startsWith('/pedidos?')) {
        return responderJson([]);
      }

      if (url === '/pedidos' && init?.method === 'POST') {
        return responderJson({ error: 'Stock insuficiente para el producto solicitado' }, 409);
      }

      return responderJson({ error: 'Ruta no simulada' }, 404);
    });

    render(
      <Provider store={crearStore()}>
        <App />
      </Provider>
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Agregar al carrito' })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Agregar al carrito' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sumar Miel de monte 450g' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar pedido' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Stock insuficiente para el producto solicitado'
      );
    });
  });
});
