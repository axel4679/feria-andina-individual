# Bitácora M4 · Calidad antes del deploy

## Tests
- **Regla elegida:** Cálculo del total del carrito (`web/src/carrito/calcularTotal.ts`) y creación transaccional de pedidos en una sola cooperativa (`POST /pedidos` según `docs/api-pedidos.md`).
- **Casos borde de la IA (✅ validados / ❌ descartados):**
  - ✅ `descuento = 0` (límite inferior, sin alteración de precio).
  - ✅ `descuento = 1` (límite superior, producto bonificado al 100 % devuelve `0`).
  - ✅ `cantidad = 0` (frontera exacta permitida frente a `cantidad < 0`).
  - ✅ `precio = 0` (producto gratuito devuelve `0`).
  - ✅ Imprecisiones de punto flotante (`0.1 + 0.2 -> 0.3` y redondeo a 2 decimales `10.005 -> 10.01`).
  - ✅ Stock exacto igual a la cantidad pedida en `POST /pedidos` (`cantidad === stock`, deja `stock = 0` y responde `201`).
  - ✅ Mismo producto repetido en varios ítems superando el stock acumulado (`3 + 3 > 5`, responde `409` y ejecuta `ROLLBACK`).
  - ✅ Producto perteneciente a otra cooperativa en `POST /pedidos` (responde `400` y no crea el pedido).
  - ❌ Conversión de monedas / tipo de cambio extranjero (no aplica al alcance en pesos de Feria Andina).
  - ❌ Rechazar cantidades decimales en `calcularTotal` (descartado porque en la feria pueden venderse productos por peso como `1.5 kg`, mientras que `POST /pedidos` sí exige enteros positivos).
- **Tests de integración con Supertest y base de prueba real (`pg-mem`):** implementados en `api/src/rutas/pedidos.routes.test.ts` (commit `fc1c35d`) con tablas reales `cooperativas`, `productos`, `pedidos` e `items_pedido` y transacciones `BEGIN`/`COMMIT`/`ROLLBACK` cubriendo `201`, `400` (validación y producto de otra cooperativa), `404` y `409` (stock acumulado con rollback). Al probar contra un motor SQL real se detectó además que `pg-mem` evaluaba mal `SET stock = stock - $1` reutilizando `$1`, por lo que se usó actualización optimista parametrizada `SET stock = $1 WHERE id = $2 AND stock = $3`.
- **Qué mostró la cobertura (`npm run coverage`):**
  - **`api/`** (`2 archivos, 12 tests`): `92.24 % Stmts | 90.16 % Branch | 100 % Funcs | 92.24 % Lines`. Quedaron sin cubrir: guarda defensiva cuando falta `validarConsultaProductos` (`productos.controller.ts:21-22`), delegación `500` de `pedidos.controller.ts:26`, rama de colisión concurrente de stock (`pedidos.service.ts:116`) y casos de `body` no-objeto en `pedidos.validaciones.ts:49-50,55-56,67-68`.
  - **`web/`** (`3 archivos, 12 tests`): `92.45 % Stmts | 84.37 % Branch | 94.11 % Funcs | 92.3 % Lines` (`calcularTotal.ts` al `100 %`). Quedaron sin cubrir: rama de catálogo vacío y fallback de error en `Catalogo.tsx:40-44`, y fallbacks de red / JSON inválido / acción `limpiarCatalogo` en `catalogoSlice.ts:34,44,90,102`.

## Refactors
*(Diagnóstico previo de 4 smells sin editar archivos; 2 refactors aplicados en commits separados manteniendo los tests en verde.)*

| Smell | Archivo | Commit |
|---|---|---|
| Aserción de tipo insegura (`as`) sobre `res.locals` sin guarda en tiempo de ejecución | `api/src/validaciones/productos.validaciones.ts` y `api/src/controladores/productos.controller.ts` | `f0b870b` |
| `try/catch` anidado y mezcla de transporte HTTP + parseo JSON en el thunk `obtenerProductos` | `web/src/catalogo/catalogoSlice.ts` | `c3ce1db` |

## Code review (PR / rama revisada: [`origin/modulo1-carrito` · commit `250eb50` de FacuHere](https://github.com/KROMA-networking/feria-andina-equipo/commit/250eb50))

| Comentario de la IA | Veredicto | Motivo |
|---|---|---|
| 1. `calcularTotal.ts:10-14` — Falta validar `precio < 0`, `descuento` fuera de `[0, 1]` y valores no finitos. | 🟢 correcto | Hoy un `descuento: 1.5` o `precio: -100` devuelve un total negativo en silencio; conviene validarlo antes de producir. |
| 2. `calcularTotal.ts:17` — `+ Number.EPSILON` pierde efecto para montos grandes en pesos (`>= 2`). | 🟢 correcto | En IEEE-754 `Number.EPSILON` es menor al ULP de montos reales en pesos; operar en centavos enteros evita errores de redondeo. |
| 3. `calcularTotal.ts:1-7` — `ItemCarrito` no está exportada mientras `calcularTotal` sí lo está. | 🟢 correcto | Exportar `ItemCarrito` evita duplicar la interfaz o caer en `any` al conectar el carrito con Redux. |
| 4. `calcularTotal.test.ts:4-21` — Faltan tests unitarios de límites (`descuento: 0`, `descuento: 1`, `cantidad: 0`). | 🟢 correcto | `AGENTS.md` pide cubrir límites y casos de error; en esta rama ya se agregaron en el commit `8738c49`. |
| 5. `web/package.json:1-11` — No configura `typescript`, `tsconfig.json` estricto ni script `typecheck`. | 🟡 discutible | Aunque `AGENTS.md` pide TypeScript estricto, ese PR era el primer setup mínimo del módulo 1; igualmente faltaba para verificar `--strict` en CI. |
| 6. `calcularTotal.ts:11-13` — No restringe cantidades decimales (`1.5`). | 🔴 incorrecto | En una feria de productos regionales (quinoa, miel, papa por peso) una cantidad decimal puede ser válida; restringirla sin consultar al negocio rompería compras a granel. |

- **Mi observación:** El commit `250eb50` mezcla el archivo `web/package-lock.json` (1255 líneas) junto con el código fuente y los tests en un solo commit, lo que dificulta revisar el diff; además, el mensaje de error `"Cantidad inválida"` no indica qué índice o producto del carrito falló cuando hay múltiples ítems.

## Seguridad
- **`npm audit`:** `found 0 vulnerabilities` en `api/` y `found 0 vulnerabilities` en `web/`.
- **Secretos en historial (`git log -p --all`):** búsqueda de `PASSWORD`, `postgres://`, `API_KEY`, `SECRET` y `.env` sin resultados; no existen credenciales ni archivos `.env` en el repositorio.
- **Revisión OWASP Top 10:2025:**
  - `A01:2025 – Broken Access Control`: `GET /productos` es catálogo público, y en el diseño de `POST /pedidos` / `GET /pedidos/:id` / `PATCH /pedidos/:id/estado` queda pendiente incorporar autenticación y verificación de pertenencia por cooperativa antes de exponer pedidos a producción.
  - `A02:2025 – Security Misconfiguration`: `api/src/app.ts` aún no deshabilita `X-Powered-By` ni agrega cabeceras de endurecimiento.
  - `A05:2025 – Injection`: consultas SQL parametrizadas (`$1`, `$2`, `$3`) tanto en `productos.service.ts` como en `pedidos.service.ts`.
- **Vulnerabilidad corregida:** Parámetros enteros sin cota superior de 32 bits en `GET /productos` (`cooperativaId` y `pagina` aceptaban hasta `Number.MAX_SAFE_INTEGER`, provocando desbordamiento de `INTEGER` / `OFFSET` en PostgreSQL con error `500` y riesgo de degradación) (**categoría OWASP: `A10:2025 – Mishandling of Exceptional Conditions`**), corregida en el commit `04153f7`.
- **Test que lo demuestra:** `GET /productos > rechaza con 400 parámetros que desbordan entero de 32 bits en PostgreSQL (A10:2025)` en `api/src/rutas/productos.routes.test.ts`:
  - **Antes del fix:** falló (`Test Files 1 failed | 1 failed | 6 passed`, `AssertionError: expected 500 to be 400`).
  - **Después del fix:** pasó (`Test Files 1 passed | 7 passed`).
