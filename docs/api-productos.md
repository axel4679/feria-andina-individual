# API de productos de Feria Andina

## Endpoint

Todas las rutas requieren cookie `feria_sesion`; la identidad y el rol se derivan del JWT y se ignoran IDs de propietario enviados por el cliente. Vendedores consultan solo productos propios; compradores consultan el catálogo completo o filtran por una de las cooperativas, con paginación aplicada por la API. Cada producto incluye `cooperativaId` para identificar públicamente al vendedor. Solo vendedores pueden crear o editar productos y la API aplica el propietario autenticado en el SQL.

| Método y ruta | Datos | Respuestas |
|---|---|---|
| `GET /productos` | `pagina` opcional; `cooperativaId` opcional para filtro comprador. | `200` catálogo propio para vendedor o catálogo comprador completo/filtrado, paginado de a 20; `400` parámetros inválidos; `401` sin sesión. |
| `POST /productos` | `nombre` (2–100), `precio` entero positivo y `stock` entero no negativo. | `201` producto creado; `400` datos inválidos; `401` sesión ausente; `403` rol insuficiente. |
| `PUT /productos/:id` | Mismos campos; propietario no aceptado desde el cliente. | `200` producto actualizado; `400` entrada/ID inválidos; `401` sin sesión; `403` rol insuficiente; `404` producto ajeno o inexistente. |

| Parámetro | Obligatorio | Regla |
|---|---|---|
| `pagina` | No | Entero positivo, por defecto `1`; páginas de 20 elementos. |
| `cooperativaId` | No | Entero positivo; los compradores filtran por cooperativa. En cuentas vendedoras se ignora y se mantiene el catálogo propio. |

| Código | Descripción |
|---|---|
| `200` | Listado paginado. |
| `400` | Página inválida. |
| `401` | Sesión ausente o vencida. |
| `500` | Error genérico sin detalle interno. |

## Estructura

- `api/src/rutas/productos.routes.ts`: conecta validación y controlador.
- `api/src/validaciones/productos.validaciones.ts`: toma la cooperativa autenticada y valida página.
- `api/src/controladores/productos.controller.ts`: llama al servicio con identidad validada.
- `api/src/servicios/productos.service.ts`: consulta con SQL parametrizado (`$1`, `$2`, `$3`).
