import type { ProductoCatalogo } from './tipos';
import estilos from './TarjetaProducto.module.css';

/**
 * Propiedades del componente `TarjetaProducto`.
 */
export interface PropsTarjetaProducto {
  producto: ProductoCatalogo;
  alAgregar?: (producto: ProductoCatalogo) => void;
  alEditar?: (producto: ProductoCatalogo) => void;
}

/**
 * Formatea un valor numérico como precio en pesos argentinos sin símbolo de divisa ambigua.
 *
 * @param precio - Precio unitario del producto.
 * @returns Cadena formateada con signo `$` y separadores locales.
 */
export function formatearPrecioPesos(precio: number): string {
  const formateado = precio.toLocaleString('es-AR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  return `$${formateado}`;
}

/**
 * Tarjeta visual de un producto del catálogo de Feria Andina.
 * Muestra nombre, precio en pesos y stock disponible, o `Sin stock` cuando `stock === 0`.
 *
 * @param props - Propiedades con los datos del producto y acción opcional para agregar al carrito.
 */
export function TarjetaProducto({ producto, alAgregar, alEditar }: PropsTarjetaProducto) {
  const sinStock = producto.stock === 0;

  return (
    <article className={estilos.tarjeta}>
      <h3 className={estilos.nombre}>{producto.nombre}</h3>
      <p>Cooperativa #{producto.cooperativaId}</p>
      <p>Técnica: {producto.tecnica ?? 'Sin especificar'}</p>
      <p className={estilos.precio}>{formatearPrecioPesos(producto.precio)}</p>
      {sinStock ? (
        <p className={estilos.sinStock}>Sin stock</p>
      ) : (
        <p className={estilos.stock}>Stock: {producto.stock}</p>
      )}
      {alAgregar && (
        <button
          type="button"
          className={estilos.botonAgregar}
          disabled={sinStock}
          onClick={() => alAgregar(producto)}
        >
          {sinStock ? 'No disponible' : 'Agregar al carrito'}
        </button>
      )}
      {alEditar && (
        <button type="button" className={estilos.botonAgregar} onClick={() => alEditar(producto)}>
          Editar producto
        </button>
      )}
    </article>
  );
}
