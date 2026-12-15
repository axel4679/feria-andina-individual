# API de productos de Feria Andina

## Endpoint

Todas las rutas requieren cookie `feria_sesion`; la identidad y el rol se derivan del JWT y se ignoran IDs de propietario enviados por el cliente. Vendedores consultan solo productos propios; compradores consultan el catálogo completo o filtran por técnica, cooperativa, o ambos, con los dos filtros aplicados en SQL antes de paginar. Cada producto incluye `cooperativaId` y `tecnica`. Solo vendedores pueden crear o editar productos y la API aplica el propietario autenticado en el SQL.

| Método y ruta | Datos | Respuestas |
|---|---|---|
| `GET /productos` | `pagina` opcional; `cooperativaId` y `tecnica` opcionales para comprador. | `200` catálogo propio para vendedor o catálogo comprador filtrado en servidor, paginado de a 20; `400` parámetros inválidos; `401` sin sesión. |
| `POST /productos` | `nombre` (2–100), `precio` entero positivo, `stock` entero no negativo y `tecnica` válida. | `201` producto creado; `400` datos inválidos; `401` sesión ausente; `403` rol insuficiente. |
| `PUT /productos/:id` | Mismos campos; propietario no aceptado desde el cliente. | `200` producto actualizado; `400` entrada/ID inválidos; `401` sin sesión; `403` rol insuficiente; `404` producto ajeno o inexistente. |

| Parámetro | Obligatorio | Regla |
|---|---|---|
| `pagina` | No | Entero positivo, por defecto `1`; páginas de 20 elementos. |
| `cooperativaId` | No | Entero positivo; los compradores filtran por cooperativa. En cuentas vendedoras se ignora y se mantiene el catálogo propio. |
| `tecnica` | No | Para compradores: `Artesanal`, `Tejido en telar` o `Cultivo orgánico`. Se combina por AND con `cooperativaId`; vendedor mantiene catálogo propio aunque envíe este parámetro. |

| Código | Descripción |
|---|---|
| `200` | Listado paginado. |
| `400` | Página inválida. |
| `401` | Sesión ausente o vencida. |
| `500` | Error genérico sin detalle interno. |

## Estructura

- `api/src/rutas/productos.routes.ts`: conecta validación y controlador.
- `api/src/validaciones/productos.validaciones.ts`: toma la cooperativa autenticada y valida página, cooperativa y técnica.
- `api/src/controladores/productos.controller.ts`: llama al servicio con identidad validada.
- `api/src/servicios/productos.service.ts`: filtra en SQL parametrizado antes de aplicar `LIMIT/OFFSET`.

## Catálogo de demostración

Las técnicas son una clasificación de demostración, no una taxonomía regional exhaustiva. Los valores controlados son `Artesanal`, `Tejido en telar` y `Cultivo orgánico`; el vendedor selecciona uno al crear o editar un producto. Al iniciar contra una base PostgreSQL externa, la API añade la columna si hace falta y completa solo las filas sin técnica: nombres con “tejid” o “telar” reciben `Tejido en telar`, nombres con “orgánico” reciben `Cultivo orgánico` y el resto recibe `Artesanal`. Es una regla de demostración por nombre, no una afirmación sobre el origen real de los productos. Se conservan las técnicas ya cargadas.

La inicialización de la API ejecuta este backfill antes de abrir el puerto; el usuario de PostgreSQL necesita permiso para alterar y actualizar la tabla. El SQL equivalente para revisar/aplicar manualmente es:

```sql
ALTER TABLE productos ADD COLUMN IF NOT EXISTS tecnica TEXT;
UPDATE productos
SET tecnica = CASE
  WHEN LOWER(nombre) LIKE '%tejid%' OR LOWER(nombre) LIKE '%telar%' THEN 'Tejido en telar'
  WHEN LOWER(nombre) LIKE '%orgánic%' OR LOWER(nombre) LIKE '%organic%' THEN 'Cultivo orgánico'
  ELSE 'Artesanal'
END
WHERE tecnica IS NULL;
```
