import type { NextFunction, Request, Response } from 'express';

/**
 * Parámetros validados para listar el catálogo de productos de una cooperativa.
 */
export interface ConsultaProductosValidada {
  cooperativaId: number;
  pagina: number;
}

/**
 * Convierte un parámetro de query a entero positivo estricto, o devuelve `null` si es inválido.
 *
 * @param valor - Valor crudo recibido en `req.query`.
 * @returns Entero positivo válido o `null`.
 */
function parsearEnteroPositivo(valor: unknown): number | null {
  if (typeof valor !== 'string') {
    return null;
  }

  const limpio = valor.trim();
  if (!/^\d+$/.test(limpio)) {
    return null;
  }

  const numero = Number(limpio);
  if (!Number.isSafeInteger(numero) || numero <= 0) {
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
  res: Response,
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
    const paginaParseada = parsearEnteroPositivo(paginaCruda);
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
