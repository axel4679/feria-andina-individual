import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { crearStore } from './store';
import type { ProductoCatalogo } from './catalogo/tipos';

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

      if (url === '/sesion' && init?.method === 'POST') return responderJson({ cooperativaId: 1, rol: 'comprador' });
      if (url === '/sesion') return responderJson({ error: 'Sesión ausente' }, 401);

      if (url.startsWith('/productos')) {
        return responderJson([
          { id: 1, cooperativaId: 1, nombre: 'Quinoa orgánica 500g', precio: 2500, stock: stockQuinoa },
          { id: 3, cooperativaId: 1, nombre: 'Papa andina morada 1kg', precio: 1800, stock: 0 },
        ]);
      }

      if (url === '/pedidos' && init?.method !== 'POST') {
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

    fireEvent.change(await screen.findByLabelText('ID de cuenta'), { target: { value: '1' } });
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'clave-prueba' } });
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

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
        items: [{ productoId: 1, cantidad: 1 }],
      }),
    });
  });

  it('muestra el error 409 cuando el backend rechaza por stock insuficiente', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input.toString();

      if (url === '/sesion' && init?.method === 'POST') return responderJson({ cooperativaId: 1, rol: 'comprador' });
      if (url === '/sesion') return responderJson({ error: 'Sesión ausente' }, 401);

      if (url.startsWith('/productos')) {
        return responderJson([
          { id: 2, cooperativaId: 1, nombre: 'Miel de monte 450g', precio: 3800, stock: 1 },
        ]);
      }

      if (url === '/pedidos' && init?.method !== 'POST') {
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

    fireEvent.change(await screen.findByLabelText('ID de cuenta'), { target: { value: '1' } });
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'clave-prueba' } });
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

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

  it('permite cerrar sesión y vuelve a mostrar el formulario de acceso', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url === '/sesion' && init?.method === 'POST') return responderJson({ cooperativaId: 1, rol: 'vendedor' });
      if (url === '/sesion' && init?.method === 'DELETE') return new Response(null, { status: 204 });
      if (url === '/sesion') return responderJson({ error: 'Sesión ausente' }, 401);
      if (url.startsWith('/productos')) return responderJson([]);
      if (url === '/pedidos') return responderJson([]);
      return responderJson({ error: 'Ruta no simulada' }, 404);
    });

    render(<Provider store={crearStore()}><App /></Provider>);
    fireEvent.change(await screen.findByLabelText('ID de cuenta'), { target: { value: '1' } });
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'clave-prueba' } });
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Cerrar sesión' }));

    expect(await screen.findByRole('button', { name: 'Iniciar sesión' })).toBeInTheDocument();
  });

  it('registra una cuenta vendedora y permite crear y editar un producto desde la interfaz', async () => {
    let productos: ProductoCatalogo[] = [];
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url === '/sesion') return responderJson({ error: 'Sesión ausente' }, 401);
      if (url === '/registro') return responderJson({ cooperativaId: 8, rol: 'vendedor' }, 201);
      if (url.startsWith('/productos') && !init?.method) return responderJson(productos);
      if (url === '/productos' && init?.method === 'POST') {
        productos = [{ id: 21, cooperativaId: 8, nombre: 'Harina nueva', precio: 1600, stock: 10, tecnica: 'Artesanal' }];
        return responderJson(productos[0], 201);
      }
      if (url === '/productos/21' && init?.method === 'PUT') {
        productos = [{ id: 21, cooperativaId: 8, nombre: 'Harina editada', precio: 1700, stock: 8, tecnica: 'Tejido en telar' }];
        return responderJson(productos[0]);
      }
      if (url === '/pedidos') return responderJson([]);
      return responderJson({ error: 'Ruta no simulada' }, 404);
    });

    render(<Provider store={crearStore()}><App /></Provider>);
    fireEvent.click(await screen.findByRole('button', { name: 'Registrarme' }));
    fireEvent.change(screen.getByLabelText('Tipo de cuenta'), { target: { value: 'vendedor' } });
    fireEvent.change(screen.getByLabelText('Nombre de la cooperativa'), { target: { value: 'Cooperativa Nueva' } });
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'Vendedor-seguro-2026' } });
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    fireEvent.change(await screen.findByLabelText('Nombre', { selector: 'input' }), { target: { value: 'Harina nueva' } });
    fireEvent.change(screen.getByLabelText('Precio'), { target: { value: '1600' } });
    fireEvent.change(screen.getByLabelText('Stock'), { target: { value: '10' } });
    fireEvent.change(screen.getByLabelText('Técnica de elaboración'), { target: { value: 'Artesanal' } });
    fireEvent.click(screen.getByRole('button', { name: 'Agregar producto' }));

    fireEvent.click(await screen.findByRole('button', { name: 'Editar producto' }));
    fireEvent.change(screen.getByLabelText('Nombre', { selector: 'input' }), { target: { value: 'Harina editada' } });
    fireEvent.change(screen.getByLabelText('Precio'), { target: { value: '1700' } });
    fireEvent.change(screen.getByLabelText('Stock'), { target: { value: '8' } });
    fireEvent.change(screen.getByLabelText('Técnica de elaboración'), { target: { value: 'Tejido en telar' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => expect(screen.getByRole('heading', { name: 'Harina editada' })).toBeInTheDocument());
    expect(screen.getByText('Técnica: Tejido en telar')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith('/registro', expect.objectContaining({ method: 'POST' }));
    expect(fetchMock).toHaveBeenCalledWith('/productos', expect.objectContaining({ method: 'POST' }));
    expect(fetchMock).toHaveBeenCalledWith('/productos/21', expect.objectContaining({ method: 'PUT' }));
  });

  it('registra un comprador, realiza una compra y muestra su historial', async () => {
    let pedidos: Array<{ id: number; cooperativaId: number; estado: string; items: Array<{ productoId: number; nombre: string; precio: number; cantidad: number }> }> = [];
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url === '/sesion') return responderJson({ error: 'Sesión ausente' }, 401);
      if (url === '/registro') return responderJson({ cooperativaId: 10, rol: 'comprador' }, 201);
      if (url.startsWith('/productos')) return responderJson(url.includes('cooperativaId=2')
        ? [{ id: 4, cooperativaId: 2, nombre: 'Miel de monte', precio: 3800, stock: 3 }]
        : [
          { id: 4, cooperativaId: 2, nombre: 'Miel de monte', precio: 3800, stock: 3 },
          { id: 5, cooperativaId: 3, nombre: 'Tejido de llama', precio: 18500, stock: 2 },
        ]);
      if (url === '/pedidos' && init?.method === 'POST') {
        pedidos = [{ id: 9, cooperativaId: 2, estado: 'pendiente', items: [{ productoId: 4, nombre: 'Miel de monte', precio: 3800, cantidad: 1 }] }];
        return responderJson({ id: 9 }, 201);
      }
      if (url === '/pedidos') return responderJson(pedidos);
      return responderJson({ error: 'Ruta no simulada' }, 404);
    });

    render(<Provider store={crearStore()}><App /></Provider>);
    fireEvent.click(await screen.findByRole('button', { name: 'Registrarme' }));
    fireEvent.change(screen.getByLabelText('Tu nombre'), { target: { value: 'Ana' } });
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'Compradora-segura-2026' } });
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    const botonesAgregar = await screen.findAllByRole('button', { name: 'Agregar al carrito' });
    fireEvent.click(botonesAgregar[0]);
    fireEvent.click(botonesAgregar[1]);
    expect(await screen.findByRole('alert')).toHaveTextContent('Cada pedido debe incluir productos de una sola cooperativa');
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar pedido' }));
    expect(await screen.findByText('Pedido #9 creado en estado pendiente. Stock actualizado.')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Historial de compras' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Pedido #9' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Marcar como preparado' })).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Filtrar por técnica'), { target: { value: 'Artesanal' } });
    expect(await screen.findByRole('heading', { name: 'Miel de monte' })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith('/productos?pagina=1&tecnica=Artesanal');
    fireEvent.change(screen.getByLabelText('Filtrar por técnica'), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Filtrar cooperativa'), { target: { value: '2' } });
    expect(await screen.findByRole('heading', { name: 'Miel de monte' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Tejido de llama' })).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith('/productos?pagina=1&cooperativaId=2');
    expect(fetchMock).toHaveBeenCalledWith('/registro', expect.objectContaining({ method: 'POST' }));
  });

  it('mantiene visible el formulario y orienta ante un error 500 de registro', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url === '/sesion') return responderJson({ error: 'Sesión ausente' }, 401);
      if (url === '/registro') return responderJson({ error: 'Error interno del servidor' }, 500);
      return responderJson({ error: 'Ruta no simulada' }, 404);
    });

    render(<Provider store={crearStore()}><App /></Provider>);
    fireEvent.click(await screen.findByRole('button', { name: 'Registrarme' }));
    fireEvent.change(screen.getByLabelText('Tu nombre'), { target: { value: 'Ana Compradora' } });
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'Compradora-segura-2026' } });
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Error interno del servidor');
    expect(screen.getByRole('alert')).toHaveTextContent('migración de la base');
    expect(screen.getByRole('button', { name: 'Crear cuenta' })).toBeInTheDocument();
  });

  it('detecta que la API activa es antigua cuando pide nombre de cooperativa al registrar comprador', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url === '/sesion') return responderJson({ error: 'Sesión ausente' }, 401);
      if (url === '/registro') return responderJson({ error: 'El nombre de cooperativa debe tener entre 2 y 100 caracteres' }, 400);
      return responderJson({ error: 'Ruta no simulada' }, 404);
    });

    render(<Provider store={crearStore()}><App /></Provider>);
    fireEvent.click(await screen.findByRole('button', { name: 'Registrarme' }));
    fireEvent.change(screen.getByLabelText('Tu nombre'), { target: { value: 'Ana Compradora' } });
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'Compradora-segura-2026' } });
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('API que respondió está desactualizada');
  });
});
