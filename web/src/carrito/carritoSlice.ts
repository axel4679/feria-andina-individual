import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { ProductoCatalogo } from '../catalogo/tipos';

/**
 * Producto agregado al carrito del pedido actual.
 */
export interface ItemCarritoPedido {
  productoId: number;
  cooperativaId: number;
  nombre: string;
  precio: number;
  cantidad: number;
  stockDisponible: number;
  descuento?: number;
}

/** Posibles estados del envío del pedido hacia `POST /pedidos`. */
export type EstadoEnvioPedido = 'inactivo' | 'enviando' | 'exito' | 'error';

/**
 * Estado global del carrito de compras en Redux.
 */
export interface EstadoCarrito {
  items: ItemCarritoPedido[];
  estadoEnvio: EstadoEnvioPedido;
  ultimoPedidoId: number | null;
  errorEnvio: string | null;
}

const estadoInicial: EstadoCarrito = {
  items: [],
  estadoEnvio: 'inactivo',
  ultimoPedidoId: null,
  errorEnvio: null,
};

function leerErrorApi(cuerpo: unknown, respaldo: string): string {
  if (
    typeof cuerpo === 'object' &&
    cuerpo !== null &&
    'error' in cuerpo &&
    typeof cuerpo.error === 'string'
  ) {
    return cuerpo.error;
  }
  return respaldo;
}

/**
 * Envía el pedido actual a `POST /pedidos` para una única cooperativa.
 */
export const confirmarPedido = createAsyncThunk<
  { id: number },
  { cooperativaId: number },
  { state: { carrito: EstadoCarrito }; rejectValue: string }
>('carrito/confirmarPedido', async ({ cooperativaId }, { getState, rejectWithValue }) => {
  const items = getState().carrito.items;
  if (items.length === 0) {
    return rejectWithValue('Agregá al menos un producto al carrito');
  }

  try {
    const respuesta = await fetch('/pedidos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: items.map(({ productoId, cantidad }) => ({ productoId, cantidad })),
      }),
    });

    let cuerpo: unknown = null;
    try {
      cuerpo = (await respuesta.json()) as unknown;
    } catch {
      cuerpo = null;
    }

    if (!respuesta.ok) {
      return rejectWithValue(leerErrorApi(cuerpo, 'No se pudo confirmar el pedido'));
    }

    return cuerpo as { id: number };
  } catch {
    return rejectWithValue('No se pudo conectar con la API de pedidos');
  }
});

/**
 * Slice de Redux Toolkit para el carrito y confirmación de pedidos.
 */
export const carritoSlice = createSlice({
  name: 'carrito',
  initialState: estadoInicial,
  reducers: {
    /** Agrega una unidad de un producto al carrito o incrementa su cantidad. */
    agregarProducto: (estado, accion: PayloadAction<ProductoCatalogo>) => {
      const producto = accion.payload;
      if (estado.items.length > 0 && estado.items[0].cooperativaId !== producto.cooperativaId) {
        estado.estadoEnvio = 'error';
        estado.errorEnvio = 'Cada pedido debe incluir productos de una sola cooperativa';
        return;
      }
      const existente = estado.items.find((item) => item.productoId === producto.id);
      if (existente) {
        existente.cantidad += 1;
        existente.stockDisponible = producto.stock;
      } else {
        estado.items.push({
          productoId: producto.id,
          cooperativaId: producto.cooperativaId,
          nombre: producto.nombre,
          precio: producto.precio,
          cantidad: 1,
          stockDisponible: producto.stock,
        });
      }
      estado.estadoEnvio = 'inactivo';
      estado.errorEnvio = null;
      estado.ultimoPedidoId = null;
    },

    /** Ajusta la cantidad de un ítem del carrito; si llega a 0 o menos, lo quita. */
    cambiarCantidad: (
      estado,
      accion: PayloadAction<{ productoId: number; delta: number }>
    ) => {
      const { productoId, delta } = accion.payload;
      const indice = estado.items.findIndex((item) => item.productoId === productoId);
      if (indice === -1) {
        return;
      }
      const nuevaCantidad = estado.items[indice].cantidad + delta;
      if (nuevaCantidad <= 0) {
        estado.items.splice(indice, 1);
      } else {
        estado.items[indice].cantidad = nuevaCantidad;
      }
      estado.estadoEnvio = 'inactivo';
      estado.errorEnvio = null;
    },

    /** Quita un producto completo del carrito. */
    quitarProducto: (estado, accion: PayloadAction<number>) => {
      estado.items = estado.items.filter((item) => item.productoId !== accion.payload);
      estado.estadoEnvio = 'inactivo';
      estado.errorEnvio = null;
    },

    /** Vacía el carrito y restablece el estado del envío (ej. al cambiar de cooperativa). */
    limpiarCarrito: () => estadoInicial,
  },
  extraReducers: (builder) => {
    builder
      .addCase(confirmarPedido.pending, (estado) => {
        estado.estadoEnvio = 'enviando';
        estado.errorEnvio = null;
        estado.ultimoPedidoId = null;
      })
      .addCase(confirmarPedido.fulfilled, (estado, accion) => {
        estado.estadoEnvio = 'exito';
        estado.ultimoPedidoId = accion.payload.id;
        estado.errorEnvio = null;
        estado.items = [];
      })
      .addCase(confirmarPedido.rejected, (estado, accion) => {
        estado.estadoEnvio = 'error';
        estado.errorEnvio =
          accion.payload ?? accion.error.message ?? 'Error al confirmar el pedido';
      });
  },
});

export const { agregarProducto, cambiarCantidad, quitarProducto, limpiarCarrito } =
  carritoSlice.actions;
export const carritoReducer = carritoSlice.reducer;
