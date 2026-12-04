import { useState } from 'react';
import { calcularTotal } from './carrito/calcularTotal';
import {
  agregarProducto,
  cambiarCantidad,
  confirmarPedido,
  limpiarCarrito,
  quitarProducto,
} from './carrito/carritoSlice';
import { Catalogo } from './catalogo/Catalogo';
import { obtenerProductos } from './catalogo/catalogoSlice';
import { formatearPrecioPesos } from './catalogo/TarjetaProducto';
import type { ProductoCatalogo } from './catalogo/tipos';
import { ListaPedidos } from './pedidos/ListaPedidos';
import { obtenerPedidosCooperativa } from './pedidos/pedidosSlice';
import { useAppDispatch, useAppSelector } from './store/hooks';
import estilos from './App.module.css';

interface CooperativaOpcion {
  id: number;
  nombre: string;
}

const COOPERATIVAS_DISPONIBLES: readonly CooperativaOpcion[] = [
  { id: 1, nombre: 'Cooperativa Quebrada' },
  { id: 2, nombre: 'Cooperativa Puna' },
  { id: 3, nombre: 'Cooperativa Valles' },
];

/**
 * Aplicación principal del MVP de Feria Andina.
 * Conecta el catálogo de cooperativas, el carrito con `calcularTotal` y el envío
 * transaccional de pedidos mediante `POST /pedidos`.
 */
export function App() {
  const dispatch = useAppDispatch();
  const [cooperativaId, setCooperativaId] = useState<number>(1);
  const [pagina, setPagina] = useState<number>(1);

  const { items, estadoEnvio, ultimoPedidoId, errorEnvio } = useAppSelector(
    (raiz) => raiz.carrito
  );

  const totalPedido = calcularTotal(items);

  function manejarCambioCooperativa(nuevoId: number): void {
    setCooperativaId(nuevoId);
    setPagina(1);
    dispatch(limpiarCarrito());
  }

  function manejarAgregarProducto(producto: ProductoCatalogo): void {
    dispatch(agregarProducto(producto));
  }

  async function manejarConfirmarPedido(): Promise<void> {
    const accion = await dispatch(confirmarPedido({ cooperativaId }));
    if (confirmarPedido.fulfilled.match(accion)) {
      void dispatch(obtenerProductos({ cooperativaId, pagina }));
      void dispatch(obtenerPedidosCooperativa(cooperativaId));
    }
  }

  const cooperativaActual = COOPERATIVAS_DISPONIBLES.find((coop) => coop.id === cooperativaId);

  return (
    <main className={estilos.pagina}>
      <header className={estilos.encabezado}>
        <div>
          <h1 className={estilos.titulo}>Feria Andina · Catálogo y Pedidos</h1>
          <p className={estilos.subtitulo}>
            MVP cooperativo · Cada pedido pertenece a una sola cooperativa.
          </p>
        </div>

        <div className={estilos.controles}>
          <label className={estilos.etiqueta} htmlFor="selector-cooperativa">
            Cooperativa:
          </label>
          <select
            id="selector-cooperativa"
            className={estilos.selector}
            value={cooperativaId}
            onChange={(evento) => manejarCambioCooperativa(Number(evento.target.value))}
          >
            {COOPERATIVAS_DISPONIBLES.map((coop) => (
              <option key={coop.id} value={coop.id}>
                {coop.nombre}
              </option>
            ))}
          </select>
        </div>
      </header>

      <div className={estilos.grilla}>
        <section className={estilos.panelCatalogo}>
          <div className={estilos.barraSuperior}>
            <h2 className={estilos.tituloSeccion}>
              Productos · {cooperativaActual?.nombre ?? `Cooperativa #${cooperativaId}`}
            </h2>
            <div className={estilos.paginacion}>
              <button
                type="button"
                className={estilos.botonSecundario}
                disabled={pagina <= 1}
                onClick={() => setPagina((actual) => Math.max(1, actual - 1))}
              >
                Anterior
              </button>
              <span>Página {pagina}</span>
              <button
                type="button"
                className={estilos.botonSecundario}
                onClick={() => setPagina((actual) => actual + 1)}
              >
                Siguiente
              </button>
            </div>
          </div>

          <Catalogo
            cooperativaId={cooperativaId}
            pagina={pagina}
            alAgregarProducto={manejarAgregarProducto}
          />
        </section>

        <aside className={estilos.panelCarrito} aria-label="Carrito de pedido">
          <h2 className={estilos.tituloSeccion}>Tu pedido</h2>
          <p className={estilos.notaRegla}>
            Al cambiar de cooperativa se vacía el carrito para mantener pedidos por cooperativa.
          </p>

          {items.length === 0 ? (
            <p className={estilos.notaRegla}>Todavía no agregaste productos.</p>
          ) : (
            <ul className={estilos.listaCarrito}>
              {items.map((item) => (
                <li key={item.productoId} className={estilos.itemCarrito}>
                  <div className={estilos.infoItem}>
                    <span className={estilos.nombreItem}>{item.nombre}</span>
                    <span className={estilos.detalleItem}>
                      {formatearPrecioPesos(item.precio)} × {item.cantidad}
                    </span>
                    {item.cantidad > item.stockDisponible && (
                      <span className={estilos.avisoStock}>
                        Supera stock ({item.stockDisponible} disp.) · devolverá 409
                      </span>
                    )}
                  </div>
                  <div className={estilos.controlesCantidad}>
                    <button
                      type="button"
                      className={estilos.botonChico}
                      aria-label={`Restar ${item.nombre}`}
                      onClick={() =>
                        dispatch(cambiarCantidad({ productoId: item.productoId, delta: -1 }))
                      }
                    >
                      -
                    </button>
                    <span>{item.cantidad}</span>
                    <button
                      type="button"
                      className={estilos.botonChico}
                      aria-label={`Sumar ${item.nombre}`}
                      onClick={() =>
                        dispatch(cambiarCantidad({ productoId: item.productoId, delta: 1 }))
                      }
                    >
                      +
                    </button>
                    <button
                      type="button"
                      className={estilos.botonChico}
                      aria-label={`Quitar ${item.nombre}`}
                      onClick={() => dispatch(quitarProducto(item.productoId))}
                    >
                      ×
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className={estilos.totalFila}>
            <span>Total</span>
            <span>{formatearPrecioPesos(totalPedido)}</span>
          </div>

          <button
            type="button"
            className={estilos.botonConfirmar}
            disabled={items.length === 0 || estadoEnvio === 'enviando'}
            onClick={() => void manejarConfirmarPedido()}
          >
            {estadoEnvio === 'enviando' ? 'Confirmando pedido...' : 'Confirmar pedido'}
          </button>

          {estadoEnvio === 'exito' && ultimoPedidoId !== null && (
            <p role="status" className={estilos.mensajeExito}>
              Pedido #{ultimoPedidoId} creado en estado pendiente. Stock actualizado.
            </p>
          )}

          {estadoEnvio === 'error' && errorEnvio && (
            <p role="alert" className={estilos.mensajeError}>
              {errorEnvio}
            </p>
          )}
        </aside>
      </div>

      <ListaPedidos cooperativaId={cooperativaId} />
    </main>
  );
}

export default App;
