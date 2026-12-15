import { useEffect, useState, type FormEvent } from 'react';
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
import { TECNICAS_CATALOGO, type ProductoCatalogo, type TecnicaCatalogo } from './catalogo/tipos';
import { ListaPedidos } from './pedidos/ListaPedidos';
import { obtenerPedidosCooperativa } from './pedidos/pedidosSlice';
import { useAppDispatch, useAppSelector } from './store/hooks';
import estilos from './App.module.css';

function obtenerErrorApi(cuerpo: unknown): string | null {
  if (typeof cuerpo === 'object' && cuerpo !== null && 'error' in cuerpo && typeof cuerpo.error === 'string') {
    return cuerpo.error;
  }
  return null;
}

const COOPERATIVAS_CATALOGO = [
  { id: 1, nombre: 'Cooperativa Quebrada' },
  { id: 2, nombre: 'Cooperativa Puna' },
  { id: 3, nombre: 'Cooperativa Valles' },
] as const;

/**
 * Aplicación principal del MVP de Feria Andina.
 * Conecta el catálogo de cooperativas, el carrito con `calcularTotal` y el envío
 * transaccional de pedidos mediante `POST /pedidos`.
 */
export function App() {
  const dispatch = useAppDispatch();
  const [cooperativaId, setCooperativaId] = useState<number | null>(null);
  const [rolCuenta, setRolCuenta] = useState<'vendedor' | 'comprador' | null>(null);
  const [sesionConsultada, setSesionConsultada] = useState(false);
  const [modoRegistro, setModoRegistro] = useState(false);
  const [nombreCuenta, setNombreCuenta] = useState('');
  const [rolRegistro, setRolRegistro] = useState<'vendedor' | 'comprador'>('comprador');
  const [identificador, setIdentificador] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [errorSesion, setErrorSesion] = useState<string | null>(null);
  const [enviandoSesion, setEnviandoSesion] = useState(false);
  const [pagina, setPagina] = useState<number>(1);
  const [filtroCatalogoId, setFiltroCatalogoId] = useState<number | null>(null);
  const [filtroTecnica, setFiltroTecnica] = useState<TecnicaCatalogo | null>(null);
  const [nombreProducto, setNombreProducto] = useState('');
  const [precioProducto, setPrecioProducto] = useState('');
  const [stockProducto, setStockProducto] = useState('0');
  const [tecnicaProducto, setTecnicaProducto] = useState<TecnicaCatalogo | ''>('');
  const [productoEditandoId, setProductoEditandoId] = useState<number | null>(null);
  const [errorProducto, setErrorProducto] = useState<string | null>(null);
  const [guardandoProducto, setGuardandoProducto] = useState(false);

  useEffect(() => {
    void fetch('/sesion')
      .then(async (respuesta) => {
        if (respuesta.ok) {
          const cuerpo: unknown = await respuesta.json();
          if (typeof cuerpo === 'object' && cuerpo !== null && 'cooperativaId' in cuerpo && typeof cuerpo.cooperativaId === 'number' && 'rol' in cuerpo && (cuerpo.rol === 'vendedor' || cuerpo.rol === 'comprador')) {
            setCooperativaId(cuerpo.cooperativaId);
            setRolCuenta(cuerpo.rol);
          }
        }
      })
      .catch(() => undefined)
      .finally(() => setSesionConsultada(true));
  }, []);

  const { items, estadoEnvio, ultimoPedidoId, errorEnvio } = useAppSelector(
    (raiz) => raiz.carrito
  );

  const totalPedido = calcularTotal(items);

  async function manejarInicioSesion(evento: FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault();
    setEnviandoSesion(true);
    setErrorSesion(null);
    try {
      const respuesta = await fetch(modoRegistro ? '/registro' : '/sesion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(modoRegistro ? { nombreCuenta, rol: rolRegistro, contrasena } : { cooperativaId: Number(identificador), contrasena }),
      });
      let cuerpo: unknown = null;
      try {
        cuerpo = await respuesta.json() as unknown;
      } catch {
        cuerpo = null;
      }
      if (!respuesta.ok) {
        const errorApi = obtenerErrorApi(cuerpo);
        if (modoRegistro && errorApi?.includes('nombre de cooperativa')) {
          setErrorSesion('La API que respondió está desactualizada. Detené la API anterior y reiniciala desde api/ de esta rama mvp para que compile el soporte de cuentas compradoras.');
          return;
        }
        const pistaServidor = respuesta.status >= 500
          ? ' Verificá la migración de la base y los registros de la API.'
          : '';
        setErrorSesion(`${modoRegistro ? 'No se pudo crear la cuenta' : 'No se pudo iniciar sesión'}${errorApi ? `: ${errorApi}` : ` (HTTP ${respuesta.status})`}.${pistaServidor}`);
        return;
      }
      if (typeof cuerpo !== 'object' || cuerpo === null || !('cooperativaId' in cuerpo) || typeof cuerpo.cooperativaId !== 'number' || !('rol' in cuerpo) || (cuerpo.rol !== 'vendedor' && cuerpo.rol !== 'comprador')) {
        setErrorSesion('El servidor respondió con datos de sesión inválidos.');
        return;
      }
      setCooperativaId(cuerpo.cooperativaId);
      setRolCuenta(cuerpo.rol);
      setContrasena('');
      setNombreCuenta('');
      setIdentificador(String(cuerpo.cooperativaId));
      setFiltroCatalogoId(null);
      setFiltroTecnica(null);
      dispatch(limpiarCarrito());
    } catch {
      setErrorSesion('No se pudo conectar con el servidor');
    } finally {
      setEnviandoSesion(false);
    }
  }

  async function manejarCerrarSesion(): Promise<void> {
    await fetch('/sesion', { method: 'DELETE' });
    setCooperativaId(null);
    setRolCuenta(null);
    setFiltroCatalogoId(null);
    setFiltroTecnica(null);
    dispatch(limpiarCarrito());
  }

  function manejarAgregarProducto(producto: ProductoCatalogo): void {
    dispatch(agregarProducto(producto));
  }

  function manejarSeleccionarEdicion(producto: ProductoCatalogo): void {
    setProductoEditandoId(producto.id);
    setNombreProducto(producto.nombre);
    setPrecioProducto(String(producto.precio));
    setStockProducto(String(producto.stock));
    setTecnicaProducto(producto.tecnica ?? '');
    setErrorProducto(null);
  }

  async function manejarGuardarProducto(evento: FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault();
    if (cooperativaId === null) return;
    setGuardandoProducto(true);
    setErrorProducto(null);
    try {
      const editando = productoEditandoId !== null;
      const respuesta = await fetch(editando ? `/productos/${productoEditandoId}` : '/productos', {
        method: editando ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre: nombreProducto, precio: Number(precioProducto), stock: Number(stockProducto), tecnica: tecnicaProducto }),
      });
      if (!respuesta.ok) {
        setErrorProducto('No se pudo guardar el producto. Revisá los datos e intentá nuevamente.');
        return;
      }
      setNombreProducto('');
      setPrecioProducto('');
      setStockProducto('0');
      setTecnicaProducto('');
      setProductoEditandoId(null);
      void dispatch(obtenerProductos({ cooperativaId, pagina, filtroCooperativaId: filtroCatalogoId ?? undefined, filtroTecnica: filtroTecnica ?? undefined }));
    } catch {
      setErrorProducto('No se pudo conectar con el servidor');
    } finally {
      setGuardandoProducto(false);
    }
  }

  async function manejarConfirmarPedido(): Promise<void> {
    if (cooperativaId === null) return;
    const accion = await dispatch(confirmarPedido({ cooperativaId }));
    if (confirmarPedido.fulfilled.match(accion)) {
      void dispatch(obtenerProductos({ cooperativaId, pagina, filtroCooperativaId: filtroCatalogoId ?? undefined, filtroTecnica: filtroTecnica ?? undefined }));
      void dispatch(obtenerPedidosCooperativa(cooperativaId));
    }
  }

  if (!sesionConsultada) return <main className={estilos.pagina}>Verificando sesión...</main>;
  if (cooperativaId === null) {
    return (
      <main className={estilos.pagina}>
        <form className={estilos.formularioSesion} onSubmit={(evento) => void manejarInicioSesion(evento)}>
          <h1 className={estilos.titulo}>Feria Andina</h1>
          <p>{modoRegistro ? 'Creá una cuenta individual para comprar o vender.' : 'Ingresá con el ID de cuenta y tu contraseña.'}</p>
          {modoRegistro ? (
            <>
              <label className={estilos.etiqueta} htmlFor="tipo-cuenta">Tipo de cuenta</label>
              <select id="tipo-cuenta" className={estilos.selector} value={rolRegistro} onChange={(evento) => setRolRegistro(evento.target.value === 'vendedor' ? 'vendedor' : 'comprador')}>
                <option value="comprador">Comprador</option>
                <option value="vendedor">Vendedor</option>
              </select>
              <label className={estilos.etiqueta} htmlFor="nombre-cuenta">{rolRegistro === 'vendedor' ? 'Nombre de la cooperativa' : 'Tu nombre'}</label>
              <input id="nombre-cuenta" className={estilos.selector} minLength={2} maxLength={100} required value={nombreCuenta} onChange={(evento) => setNombreCuenta(evento.target.value)} />
            </>
          ) : (
            <>
              <label className={estilos.etiqueta} htmlFor="identificador-cooperativa">ID de cuenta</label>
              <input id="identificador-cooperativa" className={estilos.selector} inputMode="numeric" required value={identificador} onChange={(evento) => setIdentificador(evento.target.value)} />
            </>
          )}
          <label className={estilos.etiqueta} htmlFor="contrasena">Contraseña</label>
          <input id="contrasena" className={estilos.selector} type="password" autoComplete={modoRegistro ? 'new-password' : 'current-password'} minLength={modoRegistro ? 12 : 1} maxLength={200} required value={contrasena} onChange={(evento) => setContrasena(evento.target.value)} />
          <button className={estilos.botonConfirmar} type="submit" disabled={enviandoSesion}>{enviandoSesion ? 'Procesando...' : modoRegistro ? 'Crear cuenta' : 'Iniciar sesión'}</button>
          <button type="button" className={estilos.botonSecundario} onClick={() => { setModoRegistro(!modoRegistro); setErrorSesion(null); }}>{modoRegistro ? 'Ya tengo una cuenta' : 'Registrarme'}</button>
          {errorSesion && <p role="alert" className={estilos.mensajeError}>{errorSesion}</p>}
        </form>
      </main>
    );
  }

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
          <span className={estilos.etiqueta}>{rolCuenta === 'vendedor' ? `Cooperativa #${cooperativaId}` : `Cuenta #${cooperativaId}`} · {rolCuenta}</span>
          <button type="button" className={estilos.botonSecundario} onClick={() => void manejarCerrarSesion()}>Cerrar sesión</button>
        </div>
      </header>

      {rolCuenta === 'vendedor' && (
        <form className={estilos.gestionProductos} onSubmit={(evento) => void manejarGuardarProducto(evento)}>
          <h2 className={estilos.tituloSeccion}>{productoEditandoId === null ? 'Agregar producto' : `Editar producto #${productoEditandoId}`}</h2>
          <label className={estilos.etiqueta} htmlFor="nombre-producto">Nombre</label>
          <input id="nombre-producto" className={estilos.selector} minLength={2} maxLength={100} required value={nombreProducto} onChange={(evento) => setNombreProducto(evento.target.value)} />
          <label className={estilos.etiqueta} htmlFor="precio-producto">Precio</label>
          <input id="precio-producto" className={estilos.selector} type="number" min={1} step={1} required value={precioProducto} onChange={(evento) => setPrecioProducto(evento.target.value)} />
          <label className={estilos.etiqueta} htmlFor="stock-producto">Stock</label>
          <input id="stock-producto" className={estilos.selector} type="number" min={0} step={1} required value={stockProducto} onChange={(evento) => setStockProducto(evento.target.value)} />
          <label className={estilos.etiqueta} htmlFor="tecnica-producto">Técnica de elaboración</label>
          <select id="tecnica-producto" className={estilos.selector} required value={tecnicaProducto} onChange={(evento) => setTecnicaProducto(evento.target.value as TecnicaCatalogo)}>
            <option value="" disabled>Elegí una técnica</option>
            {TECNICAS_CATALOGO.map((tecnica) => <option key={tecnica} value={tecnica}>{tecnica}</option>)}
          </select>
          <div className={estilos.controles}>
            <button className={estilos.botonConfirmar} type="submit" disabled={guardandoProducto}>{guardandoProducto ? 'Guardando...' : productoEditandoId === null ? 'Agregar producto' : 'Guardar cambios'}</button>
            {productoEditandoId !== null && <button type="button" className={estilos.botonSecundario} onClick={() => { setProductoEditandoId(null); setNombreProducto(''); setPrecioProducto(''); setStockProducto('0'); setTecnicaProducto(''); }}>Cancelar edición</button>}
          </div>
          {errorProducto && <p role="alert" className={estilos.mensajeError}>{errorProducto}</p>}
        </form>
      )}

      <div className={estilos.grilla}>
        <section className={estilos.panelCatalogo}>
          <div className={estilos.barraSuperior}>
            <h2 className={estilos.tituloSeccion}>
              {rolCuenta === 'comprador' ? 'Catálogo de cooperativas' : `Productos · Cooperativa #${cooperativaId}`}
            </h2>
            {rolCuenta === 'comprador' && (
              <label className={estilos.etiqueta} htmlFor="filtro-cooperativa">
                Filtrar cooperativa
                <select
                  id="filtro-cooperativa"
                  className={estilos.selector}
                  value={filtroCatalogoId ?? ''}
                  onChange={(evento) => {
                    const valor = evento.target.value;
                    setFiltroCatalogoId(valor === '' ? null : Number(valor));
                    setPagina(1);
                  }}
                >
                  <option value="">Todas</option>
                  {COOPERATIVAS_CATALOGO.map((cooperativa) => (
                    <option key={cooperativa.id} value={cooperativa.id}>{cooperativa.nombre}</option>
                  ))}
                </select>
              </label>
            )}
            {rolCuenta === 'comprador' && (
              <label className={estilos.etiqueta} htmlFor="filtro-tecnica">
                Filtrar por técnica
                <select
                  id="filtro-tecnica"
                  className={estilos.selector}
                  value={filtroTecnica ?? ''}
                  onChange={(evento) => {
                    const valor = evento.target.value;
                    setFiltroTecnica(valor === '' ? null : valor as TecnicaCatalogo);
                    setPagina(1);
                  }}
                >
                  <option value="">Todas</option>
                  {TECNICAS_CATALOGO.map((tecnica) => <option key={tecnica} value={tecnica}>{tecnica}</option>)}
                </select>
              </label>
            )}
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
            filtroCooperativaId={rolCuenta === 'comprador' ? filtroCatalogoId ?? undefined : undefined}
            filtroTecnica={rolCuenta === 'comprador' ? filtroTecnica ?? undefined : undefined}
            alAgregarProducto={manejarAgregarProducto}
            alEditarProducto={rolCuenta === 'vendedor' ? manejarSeleccionarEdicion : undefined}
          />
        </section>

        <aside className={estilos.panelCarrito} aria-label="Carrito de pedido">
          <h2 className={estilos.tituloSeccion}>Tu pedido</h2>
          <p className={estilos.notaRegla}>
            Cada compra agrupa productos de una sola cooperativa. El catálogo indica quién vende cada producto.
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

      {rolCuenta && <ListaPedidos cooperativaId={cooperativaId} rol={rolCuenta} />}
    </main>
  );
}

export default App;
