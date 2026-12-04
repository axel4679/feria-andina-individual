import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { crearStore } from './store';

describe('App · Flujo completo MVP Feria Andina', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('permite agregar productos al carrito, calcular el total y confirmar un pedido (201)', async () => {
    const productosIniciales = [
      { id: 1, nombre: 'Quinoa orgánica 500g', precio: 2500, stock: 8 },
      { id: 3, nombre: 'Papa andina morada 1kg', precio: 1800, stock: 0 },
    ];
    const productosActualizados = [
      { id: 1, nombre: 'Quinoa orgánica 500g', precio: 2500, stock: 7 },
      { id: 3, nombre: 'Papa andina morada 1kg', precio: 1800, stock: 0 },
    ];

    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify(productosIniciales), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ id: 1 }), {
          status: 201,
          headers: { 'Content-Type': 'application/json' },
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(productosActualizados), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      );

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
    const productos = [{ id: 2, nombre: 'Miel de monte 450g', precio: 3800, stock: 1 }];

    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify(productos), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ error: 'Stock insuficiente para el producto solicitado' }),
          {
            status: 409,
            headers: { 'Content-Type': 'application/json' },
          }
        )
      );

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
