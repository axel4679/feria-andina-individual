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
  consultaSolicitada: { cooperativaId: number; pagina: number; filtroCooperativaId?: number; filtroTecnica?: string } | null;
}

const estadoInicial: EstadoCatalogo = {
  productos: [],
  estado: 'inactivo',
  error: null,
  consultaSolicitada: null,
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
 * Lee el cuerpo JSON de una respuesta HTTP devolviendo `null` si el contenido no es JSON válido.
 */
async function leerJsonSeguro(respuesta: Response): Promise<unknown> {
  try {
    return (await respuesta.json()) as unknown;
  } catch {
    return null;
  }
}

/**
 * Ejecuta la petición HTTP para listar productos paginados de una cooperativa.
 * Devuelve el arreglo de productos o un mensaje de error controlado.
 */
async function solicitarProductos({
  cooperativaId,
  pagina = 1,
  filtroCooperativaId,
  filtroTecnica,
}: ParametrosCatalogo): Promise<{ ok: true; datos: ProductoCatalogo[] } | { ok: false; error: string }> {
  const query = new URLSearchParams({ pagina: String(pagina) });
  if (filtroCooperativaId !== undefined) query.set('cooperativaId', String(filtroCooperativaId));
  if (filtroTecnica !== undefined) query.set('tecnica', filtroTecnica);

  const respuesta = await fetch(`/productos?${query.toString()}`);
  const cuerpo = await leerJsonSeguro(respuesta);

  if (!respuesta.ok) {
    return {
      ok: false,
      error: obtenerMensajeError(cuerpo, 'No se pudo cargar el catálogo de productos'),
    };
  }

  return { ok: true, datos: cuerpo as ProductoCatalogo[] };
}

/**
 * Thunk asíncrono que obtiene los productos de una cooperativa desde `GET /productos`.
 * Soporta paginación de a 20 elementos mediante el parámetro `pagina`.
 */
export const obtenerProductos = createAsyncThunk<
  ProductoCatalogo[],
  ParametrosCatalogo,
  { rejectValue: string }
>('catalogo/obtenerProductos', async (parametros, { rejectWithValue }) => {
  try {
    const resultado = await solicitarProductos(parametros);
    if (!resultado.ok) {
      return rejectWithValue(resultado.error);
    }
    return resultado.datos;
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
      .addCase(obtenerProductos.pending, (estado, accion) => {
        estado.estado = 'cargando';
        estado.error = null;
        estado.productos = [];
        estado.consultaSolicitada = {
          cooperativaId: accion.meta.arg.cooperativaId,
          pagina: accion.meta.arg.pagina ?? 1,
          filtroCooperativaId: accion.meta.arg.filtroCooperativaId,
          filtroTecnica: accion.meta.arg.filtroTecnica,
        };
      })
      .addCase(obtenerProductos.fulfilled, (estado, accion) => {
        if (
          estado.consultaSolicitada?.cooperativaId !== accion.meta.arg.cooperativaId ||
          estado.consultaSolicitada.pagina !== (accion.meta.arg.pagina ?? 1) ||
          estado.consultaSolicitada.filtroCooperativaId !== accion.meta.arg.filtroCooperativaId ||
          estado.consultaSolicitada.filtroTecnica !== accion.meta.arg.filtroTecnica
        ) {
          return;
        }
        estado.estado = 'exito';
        estado.productos = accion.payload;
        estado.error = null;
      })
      .addCase(obtenerProductos.rejected, (estado, accion) => {
        if (
          estado.consultaSolicitada?.cooperativaId !== accion.meta.arg.cooperativaId ||
          estado.consultaSolicitada.pagina !== (accion.meta.arg.pagina ?? 1) ||
          estado.consultaSolicitada.filtroCooperativaId !== accion.meta.arg.filtroCooperativaId ||
          estado.consultaSolicitada.filtroTecnica !== accion.meta.arg.filtroTecnica
        ) {
          return;
        }
        estado.estado = 'error';
        estado.error = accion.payload ?? accion.error.message ?? 'Error al cargar el catálogo';
      });
  },
});

export const { limpiarCatalogo } = catalogoSlice.actions;
export const catalogoReducer = catalogoSlice.reducer;
