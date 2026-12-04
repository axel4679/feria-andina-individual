import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { ParametrosCatalogo, ProductoCatalogo } from './tipos';

/** Posibles estados del ciclo de carga del catálogo en Redux. */
export type EstadoCargaCatalogo = 'inactivo' | 'cargando' | 'exito' | 'error';

/**
 * Estado global del módulo de catálogo.
 */
export interface EstadoCatalogo {
  productos: ProductoCatalogo[];
  estado: EstadoCargaCatalogo;
  error: string | null;
}

const estadoInicial: EstadoCatalogo = {
  productos: [],
  estado: 'inactivo',
  error: null,
};

/**
 * Extrae un mensaje de error seguro desde una respuesta JSON sin usar `any`.
 */
function obtenerMensajeError(cuerpo: unknown, respaldo: string): string {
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
 * Thunk asíncrono que obtiene los productos de una cooperativa desde `GET /productos`.
 * Soporta paginación de a 20 elementos mediante el parámetro `pagina`.
 */
export const obtenerProductos = createAsyncThunk<
  ProductoCatalogo[],
  ParametrosCatalogo,
  { rejectValue: string }
>('catalogo/obtenerProductos', async ({ cooperativaId, pagina = 1 }, { rejectWithValue }) => {
  try {
    const query = new URLSearchParams({
      cooperativaId: String(cooperativaId),
      pagina: String(pagina),
    });

    const respuesta = await fetch(`/productos?${query.toString()}`);

    if (!respuesta.ok) {
      let cuerpoError: unknown = null;
      try {
        cuerpoError = await respuesta.json();
      } catch {
        cuerpoError = null;
      }
      return rejectWithValue(
        obtenerMensajeError(cuerpoError, 'No se pudo cargar el catálogo de productos')
      );
    }

    const productos = (await respuesta.json()) as ProductoCatalogo[];
    return productos;
  } catch {
    return rejectWithValue('No se pudo conectar con el servidor');
  }
});

/**
 * Slice de Redux Toolkit para administrar los productos del catálogo y su estado de carga.
 */
export const catalogoSlice = createSlice({
  name: 'catalogo',
  initialState: estadoInicial,
  reducers: {
    /** Reinicia el estado del catálogo a su valor inicial. */
    limpiarCatalogo: () => estadoInicial,
  },
  extraReducers: (builder) => {
    builder
      .addCase(obtenerProductos.pending, (estado) => {
        estado.estado = 'cargando';
        estado.error = null;
      })
      .addCase(obtenerProductos.fulfilled, (estado, accion) => {
        estado.estado = 'exito';
        estado.productos = accion.payload;
        estado.error = null;
      })
      .addCase(obtenerProductos.rejected, (estado, accion) => {
        estado.estado = 'error';
        estado.error = accion.payload ?? accion.error.message ?? 'Error al cargar el catálogo';
      });
  },
});

export const { limpiarCatalogo } = catalogoSlice.actions;
export const catalogoReducer = catalogoSlice.reducer;
