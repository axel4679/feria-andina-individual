import type { NextFunction, Request, Response } from 'express';

/**
 * Parámetros validados para listar el catálogo de la cooperativa autenticada.
 */
export interface ConsultaProductosValidada {
  cooperativaId: number;
  rol: 'vendedor' | 'comprador';
  pagina: number;
  cooperativaFiltroId?: number;
  tecnicaFiltro?: TecnicaProducto;
}

export const TECNICAS_PRODUCTO = ['Artesanal', 'Tejido en telar', 'Cultivo orgánico'] as const;
export type TecnicaProducto = (typeof TECNICAS_PRODUCTO)[number];

export interface EntradaProductoValidada {
  nombre: string;
  precio: number;
  stock: number;
  tecnica: TecnicaProducto;
}

/**
 * Tipado estricto de `res.locals` compartido entre el validador y el controlador de productos.
 */
export interface LocalsProductos {
  consultaProductos?: ConsultaProductosValidada;
  cooperativaIdAutenticada?: number;
  rolAutenticado?: 'vendedor' | 'comprador';
  entradaProducto?: EntradaProductoValidada;
  idProducto?: number;
}

/** Límite máximo de entero con signo de 32 bits en PostgreSQL (`INTEGER`). */
const MAX_ENTERO_PG = 2_147_483_647;

/** Límite de página cuyo desplazamiento (`(pagina - 1) * 20`) no desborda 32 bits. */
const MAX_PAGINA_VALIDA = Math.floor(MAX_ENTERO_PG / 20) + 1;

/**
 * Convierte un parámetro de query a entero positivo estricto dentro del rango admitido,
 * o devuelve `null` si es inválido.
 *
 * @param valor - Valor crudo recibido en `req.query`.
 * @param maximo - Cota superior inclusiva permitida.
 * @returns Entero positivo válido o `null`.
 */
function parsearEnteroPositivo(valor: unknown, maximo: number = MAX_ENTERO_PG): number | null {
  if (typeof valor !== 'string') {
    return null;
  }

  const limpio = valor.trim();
  if (!/^\d+$/.test(limpio)) {
    return null;
  }

  const numero = Number(limpio);
  if (!Number.isSafeInteger(numero) || numero <= 0 || numero > maximo) {
    return null;
  }

  return numero;
}

/**
 * Valida la identidad autenticada y `pagina` (opcional, por defecto 1) en `GET /productos`.
 * Si la sesión o la página no son válidas responde antes de invocar al servicio.
 *
 * @param req - Solicitud HTTP entrante.
 * @param res - Respuesta HTTP saliente; guarda los datos validados en `res.locals.consultaProductos`.
 * @param next - Callback para continuar hacia el controlador.
 */
export function validarConsultaProductos(
  req: Request,
  res: Response<unknown, LocalsProductos>,
  next: NextFunction
): void {
  const cooperativaId = res.locals.cooperativaIdAutenticada;
  const rol = res.locals.rolAutenticado;
  if (!cooperativaId) {
    res.status(401).json({ error: 'Sesión ausente o vencida' });
    return;
  }

  const paginaCruda = req.query.pagina;
  let pagina = 1;

  if (paginaCruda !== undefined) {
    const paginaParseada = parsearEnteroPositivo(paginaCruda, MAX_PAGINA_VALIDA);
    if (paginaParseada === null) {
      res.status(400).json({ error: 'pagina debe ser un entero positivo' });
      return;
    }
    pagina = paginaParseada;
  }

  if (rol !== 'vendedor' && rol !== 'comprador') {
    res.status(401).json({ error: 'Sesión ausente o vencida' });
    return;
  }

  let cooperativaFiltroId: number | undefined;
  const cooperativaFiltroCruda = req.query.cooperativaId;
  if (rol === 'comprador' && cooperativaFiltroCruda !== undefined) {
    const cooperativaFiltroParseada = parsearEnteroPositivo(cooperativaFiltroCruda);
    if (cooperativaFiltroParseada === null) {
      res.status(400).json({ error: 'cooperativaId debe ser un entero positivo' });
      return;
    }
    cooperativaFiltroId = cooperativaFiltroParseada;
  }

  let tecnicaFiltro: TecnicaProducto | undefined;
  const tecnicaCruda = req.query.tecnica;
  if (tecnicaCruda !== undefined) {
    if (typeof tecnicaCruda !== 'string' || !TECNICAS_PRODUCTO.some((tecnica) => tecnica === tecnicaCruda)) {
      res.status(400).json({ error: 'tecnica debe ser una técnica válida' });
      return;
    }
    tecnicaFiltro = tecnicaCruda as TecnicaProducto;
  }

  res.locals.consultaProductos = {
    cooperativaId,
    rol,
    pagina,
    cooperativaFiltroId,
    tecnicaFiltro,
  } satisfies ConsultaProductosValidada;

  next();
}

export function validarEntradaProducto(
  req: Request,
  res: Response<unknown, LocalsProductos>,
  next: NextFunction
): void {
  const cuerpo: unknown = req.body;
  if (typeof cuerpo !== 'object' || cuerpo === null || Array.isArray(cuerpo)) {
    res.status(400).json({ error: 'Los datos del producto son inválidos' });
    return;
  }
  const datos = cuerpo as Record<string, unknown>;
  const nombre = typeof datos.nombre === 'string' ? datos.nombre.trim() : '';
  if (nombre.length < 2 || nombre.length > 100) {
    res.status(400).json({ error: 'El nombre debe tener entre 2 y 100 caracteres' });
    return;
  }
  if (!Number.isSafeInteger(datos.precio) || (datos.precio as number) <= 0 || (datos.precio as number) > MAX_ENTERO_PG) {
    res.status(400).json({ error: 'El precio debe ser un entero positivo válido' });
    return;
  }
  if (!Number.isSafeInteger(datos.stock) || (datos.stock as number) < 0 || (datos.stock as number) > MAX_ENTERO_PG) {
    res.status(400).json({ error: 'El stock debe ser un entero no negativo válido' });
    return;
  }
  if (typeof datos.tecnica !== 'string' || !TECNICAS_PRODUCTO.some((tecnica) => tecnica === datos.tecnica)) {
    res.status(400).json({ error: 'La técnica del producto no es válida' });
    return;
  }
  res.locals.entradaProducto = {
    nombre,
    precio: datos.precio as number,
    stock: datos.stock as number,
    tecnica: datos.tecnica as TecnicaProducto,
  };
  next();
}

export function validarIdProducto(
  req: Request,
  res: Response<unknown, LocalsProductos>,
  next: NextFunction
): void {
  const id = parsearEnteroPositivo(req.params.id);
  if (id === null) {
    res.status(400).json({ error: 'id de producto inválido' });
    return;
  }
  res.locals.idProducto = id;
  next();
}
