import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

/**
 * Ítem incluido dentro de un pedido consultado desde la API.
 */
export interface ItemPedidoDetalle {
  productoId: number;
  nombre: string;
  precio: number;
  cantidad: number;
}

/**
 * Pedido registrado para una cooperativa con su estado e ítems.
 */
export interface PedidoDetalle {
  id: number;
  cooperativaId: number;
  estado: string;
  items: ItemPedidoDetalle[];
}

/** Posibles estados de carga del listado de pedidos. */
export type EstadoCargaPedidos = 'inactivo' | 'cargando' | 'exito' | 'error';

/**
 * Estado global del módulo de pedidos en Redux.
 */
export interface EstadoPedidos {
  pedidos: PedidoDetalle[];
  estadoCarga: EstadoCargaPedidos;
  error: string | null;
  actualizandoId: number | null;
  cooperativaIdSolicitada: number | null;
}

const estadoInicial: EstadoPedidos = {
  pedidos: [],
  estadoCarga: 'inactivo',
  error: null,
  actualizandoId: null,
  cooperativaIdSolicitada: null,
};

function leerError(cuerpo: unknown, respaldo: string): string {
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

async function leerJson(respuesta: Response): Promise<unknown> {
  try {
    return (await respuesta.json()) as unknown;
  } catch {
    return null;
  }
}

/**
 * Obtiene los pedidos de una cooperativa mediante `GET /pedidos?cooperativaId=...`.
 */
export const obtenerPedidosCooperativa = createAsyncThunk<
  PedidoDetalle[],
  number,
  { rejectValue: string }
>('pedidos/obtenerPorCooperativa', async (cooperativaId, { rejectWithValue }) => {
  try {
    const query = new URLSearchParams({ cooperativaId: String(cooperativaId) });
    const respuesta = await fetch(`/pedidos?${query.toString()}`);
    const cuerpo = await leerJson(respuesta);

    if (!respuesta.ok) {
      return rejectWithValue(leerError(cuerpo, 'No se pudieron cargar los pedidos'));
    }
    return cuerpo as PedidoDetalle[];
  } catch {
    return rejectWithValue('No se pudo conectar para cargar los pedidos');
  }
});

/**
 * Marca un pedido como `preparado` mediante `PATCH /pedidos/:id/estado`.
 */
export const marcarPedidoPreparado = createAsyncThunk<
  PedidoDetalle,
  { pedidoId: number; cooperativaId: number },
  { rejectValue: string }
>('pedidos/marcarPreparado', async ({ pedidoId, cooperativaId }, { rejectWithValue }) => {
  try {
    const query = new URLSearchParams({ cooperativaId: String(cooperativaId) });
    const respuesta = await fetch(`/pedidos/${pedidoId}/estado?${query.toString()}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ estado: 'preparado' }),
    });
    const cuerpo = await leerJson(respuesta);

    if (!respuesta.ok) {
      return rejectWithValue(leerError(cuerpo, 'No se pudo actualizar el estado del pedido'));
    }
    return cuerpo as PedidoDetalle;
  } catch {
    return rejectWithValue('No se pudo conectar para actualizar el pedido');
  }
});

/**
 * Slice de Redux Toolkit para listar pedidos y actualizar su estado.
 */
export const pedidosSlice = createSlice({
  name: 'pedidos',
  initialState: estadoInicial,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(obtenerPedidosCooperativa.pending, (estado, accion) => {
        estado.estadoCarga = 'cargando';
        estado.error = null;
        estado.pedidos = [];
        estado.cooperativaIdSolicitada = accion.meta.arg;
      })
      .addCase(obtenerPedidosCooperativa.fulfilled, (estado, accion) => {
        if (estado.cooperativaIdSolicitada !== accion.meta.arg) return;
        estado.estadoCarga = 'exito';
        estado.pedidos = accion.payload;
        estado.error = null;
      })
      .addCase(obtenerPedidosCooperativa.rejected, (estado, accion) => {
        if (estado.cooperativaIdSolicitada !== accion.meta.arg) return;
        estado.estadoCarga = 'error';
        estado.error = accion.payload ?? accion.error.message ?? 'Error al cargar los pedidos';
      })
      .addCase(marcarPedidoPreparado.pending, (estado, accion) => {
        estado.actualizandoId = accion.meta.arg.pedidoId;
        estado.error = null;
      })
      .addCase(marcarPedidoPreparado.fulfilled, (estado, accion) => {
        if (
          accion.meta.arg.cooperativaId !== estado.cooperativaIdSolicitada ||
          accion.payload.cooperativaId !== estado.cooperativaIdSolicitada
        ) {
          return;
        }
        estado.actualizandoId = null;
        const indice = estado.pedidos.findIndex((pedido) => pedido.id === accion.payload.id);
        if (indice !== -1) {
          estado.pedidos[indice] = accion.payload;
        }
      })
      .addCase(marcarPedidoPreparado.rejected, (estado, accion) => {
        if (accion.meta.arg.cooperativaId !== estado.cooperativaIdSolicitada) return;
        estado.actualizandoId = null;
        estado.error = accion.payload ?? accion.error.message ?? 'Error al actualizar el pedido';
      });
  },
});

export const pedidosReducer = pedidosSlice.reducer;
