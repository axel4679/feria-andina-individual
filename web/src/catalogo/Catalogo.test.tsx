import { render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { crearStore } from '../store';
import { Catalogo } from './Catalogo';

describe('Catalogo', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('muestra estado de carga y luego renderiza los productos obtenidos desde Redux', async () => {
    const productosMock = [
      { id: 10, cooperativaId: 2, nombre: 'Papa andina 1kg', precio: 1800, stock: 5, tecnica: 'Cultivo orgánico' },
      { id: 11, cooperativaId: 2, nombre: 'Charqui artesanal', precio: 5400, stock: 0, tecnica: 'Artesanal' },
    ];

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify(productosMock), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    const store = crearStore();

    render(
      <Provider store={store}>
        <Catalogo cooperativaId={2} pagina={1} />
      </Provider>
    );

    expect(screen.getByRole('status')).toHaveTextContent('Cargando catálogo...');

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Papa andina 1kg' })).toBeInTheDocument();
    });

    expect(screen.getByRole('heading', { name: 'Charqui artesanal' })).toBeInTheDocument();
    expect(screen.getByText('Sin stock')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith('/productos?pagina=1');
  });

  it('muestra mensaje de error cuando la API responde con fallo', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ error: 'cooperativaId debe ser un entero positivo' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    const store = crearStore();

    render(
      <Provider store={store}>
        <Catalogo cooperativaId={0} />
      </Provider>
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'cooperativaId debe ser un entero positivo'
      );
    });
  });

  it('envía a la API los filtros de técnica y cooperativa y pagina desde el servidor', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify([]), { status: 200, headers: { 'Content-Type': 'application/json' } })
    );
    render(<Provider store={crearStore()}><Catalogo cooperativaId={7} pagina={2} filtroCooperativaId={3} filtroTecnica="Tejido en telar" /></Provider>);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/productos?pagina=2&cooperativaId=3&tecnica=Tejido+en+telar'));
  });
});
