import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { obtenerProductos } from './catalogoSlice';
import { TarjetaProducto } from './TarjetaProducto';
import type { ProductoCatalogo, TecnicaCatalogo } from './tipos';
import estilos from './Catalogo.module.css';

/**
 * Propiedades del componente `Catalogo`.
 */
export interface PropsCatalogo {
  cooperativaId: number;
  pagina?: number;
  filtroCooperativaId?: number;
  filtroTecnica?: TecnicaCatalogo;
  alAgregarProducto?: (producto: ProductoCatalogo) => void;
  alEditarProducto?: (producto: ProductoCatalogo) => void;
}

/**
 * Pantalla de catálogo de productos de una cooperativa.
 * Consume el estado global de Redux mediante hooks tipados y renderiza los estados de carga,
 * error, catálogo vacío y grilla de `TarjetaProducto` con keys estables por `id`.
 *
 * @param props - Identificador de la cooperativa, página opcional y callback opcional de carrito.
 */
export function Catalogo({ cooperativaId, pagina = 1, filtroCooperativaId, filtroTecnica, alAgregarProducto, alEditarProducto }: PropsCatalogo) {
  const dispatch = useAppDispatch();
  const { productos, estado, error, consultaSolicitada } = useAppSelector(
    (raiz) => raiz.catalogo
  );
  const consultaCoincide =
    consultaSolicitada?.cooperativaId === cooperativaId &&
    consultaSolicitada.pagina === pagina &&
    consultaSolicitada.filtroCooperativaId === filtroCooperativaId &&
    consultaSolicitada.filtroTecnica === filtroTecnica;
  const estadoVisible = consultaCoincide ? estado : 'cargando';
  const productosVisibles = consultaCoincide ? productos : [];

  useEffect(() => {
    void dispatch(obtenerProductos({ cooperativaId, pagina, filtroCooperativaId, filtroTecnica }));
  }, [dispatch, cooperativaId, pagina, filtroCooperativaId, filtroTecnica]);

  return (
    <section className={estilos.contenedor} aria-label="Catálogo de productos">
      {estadoVisible === 'cargando' && (
        <p role="status" className={estilos.mensaje}>
          Cargando catálogo...
        </p>
      )}

      {estadoVisible === 'error' && (
        <p role="alert" className={estilos.error}>
          {error ?? 'Ocurrió un error al cargar el catálogo'}
        </p>
      )}

      {estadoVisible === 'exito' && productosVisibles.length === 0 && (
        <p className={estilos.mensaje}>No hay productos disponibles para esta cooperativa.</p>
      )}

      {estadoVisible === 'exito' && productosVisibles.length > 0 && (
        <ul className={estilos.lista}>
          {productosVisibles.map((producto) => (
            <li key={producto.id} className={estilos.item}>
              <TarjetaProducto producto={producto} alAgregar={alAgregarProducto} alEditar={alEditarProducto} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
