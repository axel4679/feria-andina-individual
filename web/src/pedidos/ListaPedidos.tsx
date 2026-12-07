import { useEffect } from 'react';
import { calcularTotal } from '../carrito/calcularTotal';
import { formatearPrecioPesos } from '../catalogo/TarjetaProducto';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { marcarPedidoPreparado, obtenerPedidosCooperativa } from './pedidosSlice';
import estilos from './ListaPedidos.module.css';

/**
 * Propiedades del componente `ListaPedidos`.
 */
export interface PropsListaPedidos {
  cooperativaId: number;
  rol: 'vendedor' | 'comprador';
}

/**
 * Muestra los pedidos realizados a una cooperativa, sus ítems, su estado (`pendiente` o `preparado`)
 * y permite marcar los pedidos pendientes como `preparado` mediante `PATCH /pedidos/:id/estado`.
 *
 * @param props - Identificador de la cooperativa seleccionada.
 */
export function ListaPedidos({ cooperativaId, rol }: PropsListaPedidos) {
  const dispatch = useAppDispatch();
  const { pedidos, estadoCarga, error, actualizandoId, cooperativaIdSolicitada } = useAppSelector(
    (raiz) => raiz.pedidos
  );
  const cooperativaCoincide = cooperativaIdSolicitada === cooperativaId;
  const pedidosVisibles = cooperativaCoincide ? pedidos : [];
  const estadoCargaVisible = cooperativaCoincide ? estadoCarga : 'cargando';
  const errorVisible = cooperativaCoincide ? error : null;

  useEffect(() => {
    void dispatch(obtenerPedidosCooperativa(cooperativaId));
  }, [dispatch, cooperativaId]);

  return (
    <section className={estilos.contenedor} aria-label="Pedidos de la cooperativa">
      <div className={estilos.encabezado}>
        <h2 className={estilos.titulo}>{rol === 'comprador' ? 'Historial de compras' : 'Pedidos recibidos por la cooperativa'}</h2>
      </div>

      {estadoCargaVisible === 'cargando' && pedidosVisibles.length === 0 && (
        <p className={estilos.mensaje}>Cargando pedidos...</p>
      )}

      {errorVisible && (
        <p role="alert" className={estilos.error}>
          {errorVisible}
        </p>
      )}

      {estadoCargaVisible === 'exito' && pedidosVisibles.length === 0 && (
        <p className={estilos.mensaje}>{rol === 'comprador' ? 'Todavía no realizaste compras.' : 'Todavía no hay pedidos registrados para esta cooperativa.'}</p>
      )}

      {pedidosVisibles.length > 0 && (
        <ul className={estilos.lista}>
          {pedidosVisibles.map((pedido) => {
            const esPreparado = pedido.estado === 'preparado';
            const totalPedido = calcularTotal(pedido.items);
            return (
              <li key={pedido.id} className={estilos.tarjeta}>
                <div className={estilos.cabeceraTarjeta}>
                  <h3 className={estilos.numeroPedido}>Pedido #{pedido.id}</h3>
                  <span
                    className={
                      esPreparado ? estilos.estadoPreparado : estilos.estadoPendiente
                    }
                  >
                    {pedido.estado}
                  </span>
                </div>

                <ul className={estilos.items}>
                  {pedido.items.map((item, indice) => (
                    <li key={`${pedido.id}-${item.productoId}-${indice}`}>
                      {item.nombre} × {item.cantidad} ({formatearPrecioPesos(item.precio)} c/u)
                    </li>
                  ))}
                </ul>

                <p className={estilos.total}>Total: {formatearPrecioPesos(totalPedido)}</p>

                {rol === 'vendedor' && !esPreparado && (
                  <button
                    type="button"
                    className={estilos.botonPreparar}
                    disabled={actualizandoId === pedido.id}
                    onClick={() =>
                      void dispatch(marcarPedidoPreparado({ pedidoId: pedido.id, cooperativaId }))
                    }
                  >
                    {actualizandoId === pedido.id
                      ? 'Actualizando...'
                      : 'Marcar como preparado'}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
