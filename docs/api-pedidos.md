# API de pedidos de Feria Andina

## Identidad y sesión

Cada cuenta tiene una fila propia en `cuentas_cooperativa`, vinculada 1:1 a un ID generado de `cooperativas`; este ID funciona como identidad privada de la cuenta, incluso para compradores, y no permite reclamar otra fila. `POST /registro` recibe `nombreCuenta`, `rol` (`vendedor` o `comprador`) y `contrasena`; vendedor nombra su cooperativa y comprador registra su nombre. El rol nunca puede ser `admin` ni se modifica después del alta. El ID generado se usa para iniciar sesión. La API almacena únicamente un hash `scrypt` con salt. El JWT de ocho horas va en cookie `feria_sesion` (`HttpOnly`, `SameSite=Lax`, `Secure` en producción); el navegador no lo guarda en `localStorage`.

| Método y ruta | Uso | Respuestas |
|---|---|---|
| `POST /sesion` | `cooperativaId` entero positivo y `contrasena` (1–200 caracteres). | `200` `{ cooperativaId, rol }`; `400` campos inválidos; `401` credenciales inválidas. |
| `POST /registro` | `nombreCuenta` (2–100), `rol` (`vendedor` o `comprador`) y `contrasena` (12–200). Ignora IDs de propietario adicionales. | `201` `{ cooperativaId, rol }` y sesión en cookie; `400` campos inválidos/rol no permitido; `500` fallo genérico. |
| `GET /sesion` | Comprueba la cookie y devuelve la identidad autenticada. | `200` `{ cooperativaId, rol }`; `401` sesión ausente o vencida. |
| `DELETE /sesion` | Borra la cookie del navegador. | `204`. |

Todas las rutas `/productos` y `/pedidos` requieren sesión. Los vendedores solo ven productos propios y pueden crear/editar sus productos; compradores ven el catálogo de todas las cooperativas y pueden filtrarlo con `cooperativaId`. La API deriva rol e identidad del JWT e ignora IDs de propietario del cuerpo/query; un filtro solo acota el catálogo comprador y nunca amplía el catálogo de una cuenta vendedora. En `POST /pedidos`, el vendedor destino se infiere desde los productos; un pedido debe contener productos de una sola cooperativa. `pedidos.cooperativa_id` guarda el vendedor destino y `pedidos.comprador_id` guarda la cuenta compradora autenticada cuando compra un comprador. Para conservar el flujo anterior, una cuenta vendedora también puede generar un pedido limitado a su propio catálogo; esos pedidos tienen `comprador_id = NULL`. Los compradores solo ven su historial; los vendedores solo reciben pedidos dirigidos a su cooperativa y pueden marcarlos preparados.

## Endpoints privados

| Método y ruta | Datos de entrada | Respuesta exitosa | Errores |
|---|---|---|---|
| `GET /productos` | `pagina` opcional; `cooperativaId` opcional como filtro comprador. | `200` vendedores: productos propios; compradores: catálogo completo o filtrado, paginado, con `cooperativaId` vendedor en cada producto. | `400` página o filtro inválido; `401` sesión ausente/vencida. |
| `POST /productos` | `nombre`, `precio` entero positivo y `stock` entero no negativo. | `201` producto creado. | `400` datos inválidos; `401` sin sesión; `403` rol insuficiente. |
| `PUT /productos/:id` | Mismos campos; no acepta propietario del cliente. | `200` producto actualizado. | `400` datos o ID inválidos; `401` sin sesión; `403` rol insuficiente; `404` ajeno o inexistente. |
| `GET /pedidos` | Sin parámetros requeridos. | `200` compradores: historial propio; vendedores: pedidos recibidos por su cooperativa. | `401` sesión ausente/vencida. |
| `GET /pedidos/:id` | ID positivo en la ruta. | `200` detalle si es compra propia o pedido dirigido a la cooperativa autenticada. | `400` ID inválido; `401` sesión ausente/vencida; `404` ajeno o inexistente. |
| `POST /pedidos` | `items` no vacío; cada elemento tiene `productoId` y `cantidad` positivos; todos deben pertenecer al mismo vendedor. | `201` `{ id }`; comprador queda asociado desde la sesión. | `400` datos inválidos o mezcla de vendedores; `401` sin sesión; `404` producto inexistente; `409` stock insuficiente. |
| `PATCH /pedidos/:id/estado` | Solo vendedor; estado `preparado`. | `200` detalle actualizado. | `400` ID/estado inválido; `401` sin sesión; `403` rol comprador; `404` pedido ajeno o inexistente. |

## Aprovisionamiento de cuentas

La tabla requerida en PostgreSQL es:

```sql
CREATE TABLE cuentas_cooperativa (
  cooperativa_id INTEGER PRIMARY KEY REFERENCES cooperativas(id),
  hash_contrasena TEXT NOT NULL,
  rol TEXT NOT NULL DEFAULT 'vendedor' CHECK (rol IN ('vendedor', 'comprador'))
);
```

Para una base anterior, aplicar una vez esta migración antes de desplegar:

```sql
ALTER TABLE cuentas_cooperativa
  ADD COLUMN IF NOT EXISTS rol TEXT NOT NULL DEFAULT 'vendedor';
ALTER TABLE cuentas_cooperativa
  DROP CONSTRAINT IF EXISTS cuentas_cooperativa_rol_check;
ALTER TABLE cuentas_cooperativa
  ADD CONSTRAINT cuentas_cooperativa_rol_check CHECK (rol IN ('vendedor', 'comprador'));
ALTER TABLE pedidos
  ADD COLUMN IF NOT EXISTS comprador_id INTEGER REFERENCES cooperativas(id);
ALTER TABLE productos
  ADD COLUMN IF NOT EXISTS tecnica TEXT;
UPDATE productos
SET tecnica = CASE
  WHEN LOWER(nombre) LIKE '%tejid%' OR LOWER(nombre) LIKE '%telar%' THEN 'Tejido en telar'
  WHEN LOWER(nombre) LIKE '%orgánic%' OR LOWER(nombre) LIKE '%organic%' THEN 'Cultivo orgánico'
  ELSE 'Artesanal'
END
WHERE tecnica IS NULL;
```

Los pedidos previos conservan `comprador_id = NULL` y siguen visibles para el vendedor destino; no aparecen en historiales de compradores.

El equipo puede aprovisionar cuentas existentes con `npm run generar-hash-cuenta` desde `api/` (esa herramienta crea vendedores). Para registro abierto, la API crea una identidad nueva y una cuenta con el rol elegido. La contraseña debe tener al menos 12 caracteres.

En despliegues, configurar `AUTH_JWT_SECRET` con al menos 32 bytes aleatorios y estable entre reinicios. Si no se configura, el proceso usa una clave aleatoria solo en el entorno local; las sesiones se invalidan al reiniciar.

Los errores inesperados devuelven `{ "error": "Error interno del servidor" }`; el detalle queda en los logs del servidor.
