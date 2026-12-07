import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TarjetaProducto } from './TarjetaProducto';

describe('TarjetaProducto', () => {
  it('muestra nombre, precio en pesos y stock disponible', () => {
    render(
      <TarjetaProducto
        producto={{
          id: 1,
          cooperativaId: 1,
          nombre: 'Quinoa orgánica 500g',
          precio: 2500,
          stock: 12,
        }}
      />
    );

    expect(screen.getByRole('heading', { name: 'Quinoa orgánica 500g' })).toBeInTheDocument();
    expect(screen.getByText('$2.500')).toBeInTheDocument();
    expect(screen.getByText('Stock: 12')).toBeInTheDocument();
    expect(screen.queryByText('Sin stock')).not.toBeInTheDocument();
  });

  it('muestra "Sin stock" cuando el stock del producto es 0', () => {
    render(
      <TarjetaProducto
        producto={{
          id: 2,
          cooperativaId: 1,
          nombre: 'Miel de monte 450g',
          precio: 3800,
          stock: 0,
        }}
      />
    );

    expect(screen.getByRole('heading', { name: 'Miel de monte 450g' })).toBeInTheDocument();
    expect(screen.getByText('$3.800')).toBeInTheDocument();
    expect(screen.getByText('Sin stock')).toBeInTheDocument();
    expect(screen.queryByText('Stock: 0')).not.toBeInTheDocument();
  });
});
