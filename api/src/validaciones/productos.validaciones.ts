import type { NextFunction, Request, Response } from 'express';

/**
 * Parámetros validados para listar el catálogo de productos de una cooperativa.
 */
export interface ConsultaProductosValidada {
  cooperativaId: number;
  pagina: number;
}

/**
 * Tipado estricto de `res.locals` compartido entre el validador y el controlador de productos.
 */
export interface LocalsProductos {
  consultaProductos?: ConsultaProductosValidada;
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
 * Valida `cooperativaId` (obligatorio) y `pagina` (opcional, por defecto 1) en `GET /productos`.
 * Si algún parámetro es inválido responde `400` con `{ error }` antes de invocar al servicio.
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
  const cooperativaId = parsearEnteroPositivo(req.query.cooperativaId);
  if (cooperativaId === null) {
    res.status(400).json({ error: 'cooperativaId debe ser un entero positivo' });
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

  res.locals.consultaProductos = {
    cooperativaId,
    pagina,
  } satisfies ConsultaProductosValidada;

  next();
}
