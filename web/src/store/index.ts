import { configureStore } from '@reduxjs/toolkit';
import { carritoReducer } from '../carrito/carritoSlice';
import { catalogoReducer } from '../catalogo/catalogoSlice';
import { pedidosReducer } from '../pedidos/pedidosSlice';

/**
 * Crea una instancia del store de Redux de Feria Andina.
 * Se expone como fábrica para aislar el estado en los tests.
 */
export function crearStore() {
  return configureStore({
    reducer: {
      catalogo: catalogoReducer,
      carrito: carritoReducer,
      pedidos: pedidosReducer,
    },
  });
}

/** Store principal de la aplicación web. */
export const store = crearStore();

/** Tipo del estado raíz inferido desde el store. */
export type RootState = ReturnType<typeof store.getState>;

/** Tipo del dispatch de la aplicación. */
export type AppDispatch = typeof store.dispatch;
