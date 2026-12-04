import { useDispatch, useSelector, type TypedUseSelectorHook } from 'react-redux';
import type { AppDispatch, RootState } from './index';

/**
 * Hook tipado para despachar acciones y thunks hacia el store de Redux.
 */
export const useAppDispatch: () => AppDispatch = useDispatch;

/**
 * Hook tipado para leer porciones del estado global de Redux.
 */
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
