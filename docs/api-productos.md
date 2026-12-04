# API de productos de Feria Andina

Documentación del endpoint del catálogo de productos por cooperativa.

## Endpoint

`GET /productos`

Devuelve el listado paginado de productos pertenecientes a una cooperativa, incluyendo únicamente las columnas requeridas por el frontend (`id`, `nombre`, `precio`, `stock`).

### Parámetros de consulta (query params)

| Parámetro | Obligatorio | Tipo | Regla |
|---|---|---|---|
| `cooperativaId` | Sí | Entero positivo | Debe ser un número entero mayor a `0`. |
| `pagina` | No | Entero positivo | Por defecto `1`. Página de 20 elementos (`LIMIT 20 OFFSET (pagina - 1) * 20`). |

### Respuestas

| Código | Descripción | Cuerpo de ejemplo |
|---|---|---|
| `200` | Listado de productos de la cooperativa | `[{"id": 1, "nombre": "Quinoa orgánica 500g", "precio": 2500, "stock": 12}]` |
| `400` | Parámetro faltante o inválido | `{"error": "cooperativaId debe ser un entero positivo"}` |
| `500` | Error inesperado del servidor (sin exponer detalle interno) | `{"error": "Error interno del servidor"}` |

## Estructura en Express

- `api/src/rutas/productos.routes.ts`: registra `GET /productos` con validación previa.
- `api/src/validaciones/productos.validaciones.ts`: valida `cooperativaId` y `pagina` antes de invocar al servicio.
- `api/src/controladores/productos.controller.ts`: lee los parámetros validados, llama al servicio y delega errores inesperados.
- `api/src/servicios/productos.service.ts`: ejecuta la consulta SQL parametrizada (`$1`, `$2`, `$3`) seleccionando únicamente `id`, `nombre`, `precio` y `stock`.
