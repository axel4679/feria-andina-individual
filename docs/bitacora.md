# Bitácora unificada · Feria Andina

## Alcance y fuentes

Esta bitácora consolida `bitacora-m2.md` a `bitacora-m5.md`, los commits disponibles en el historial local y los cambios revisados el 2026-12-04 y el 2026-12-06. El commit local `538ee4b` contiene cambios previos de aislamiento por cooperativa, control de respuestas atrasadas, CSS móvil y documentación. El trabajo local de registro vendedor/comprador, productos y compras verificado el 2026-12-06 está sin publicar ni integrar en `main`; no se presenta como decisión aprobada por todo el equipo.

Las bitácoras originales registran actividad de Codex y Antigravity. No siempre identifican quién tomó la decisión final, duración de cada tarea ni todos los prompts completos; esos datos no se infieren aquí.

## Decisiones, veredictos y verificación

| Etapa / referencia | Decisión o propuesta | Veredicto | Cómo se verificó / evidencia |
|---|---|---|---|
| M2 · `docs/api-pedidos.md` | Un pedido pertenece a una sola cooperativa y todos sus productos deben ser de esa cooperativa. | **Aceptada por el equipo**, según M2. | Modelo y contrato escritos en `docs/api-pedidos.md`; la creación comprueba pertenencia y la prueba de integración espera 400 ante producto de otra cooperativa. |
| M2 · estados del pedido | Crear en `pendiente`; permitir pasar a `preparado`; repetir `preparado` de forma idempotente. | **Implementada; la bitácora original la dejó como propuesta** y no registra confirmación final del equipo. | `PATCH /pedidos/:id/estado`; test de primer cambio, repetición y rechazo de volver a `pendiente`. Confirmar la regla con el equipo. |
| M2 · separación de capas | Validar en ruta; separar rutas, controladores y servicios; responder errores según contrato. | **Adoptada en la implementación.** | Estructura presente en `api/src/`; integración cubierta con Supertest y `pg-mem`. |
| M3 · catálogo | Validar query params estrictamente y seleccionar solo las columnas necesarias con SQL parametrizado. | **Aceptada.** | `GET /productos`, tests de entradas inválidas y cotas; consultas con `$1`, `$2`, `$3`. |
| M3 · dependencias web | Mantener versiones compatibles con React 18 y Vitest 4 al encontrar incompatibilidad de versiones más nuevas. | **Ajustada por compatibilidad**, según M3. | Bitácora M3 registra los paquetes incompatibles y sus versiones fijadas; los tests de web pasaron después del ajuste. No se registra duración. |
| M3 · estado compartido | Guardar carga del catálogo en Redux y aislar store/DOM en tests. | **Aceptada.** | `catalogoSlice`, `crearStore()` y limpieza de Testing Library; tests de catálogo. |
| M3 · error interno | Centralizar errores 500 y no exponer el detalle al cliente. | **Aceptada.** | Middleware de `api/src/app.ts` y test Supertest que espera un mensaje genérico. |
| M4 · límites de negocio | Probar descuentos 0/1, precio 0, cantidad 0 en total, redondeo, stock exacto y repetición de producto que supera stock. | **Casos aceptados y registrados como validados.** | Tests unitarios de `calcularTotal` y tests de integración de creación/rollback descritos en M4. |
| M4 · cantidades decimales en carrito | Rechazar decimales en `calcularTotal`. | **Descartada** porque la bitácora considera posibles ventas por peso. La API de pedidos mantiene cantidades enteras según su contrato. | M4 registra el razonamiento y los tests de frontera; el equipo debe confirmar si sigue vigente la distinción negocio/UI frente a API. |
| M4 · monedas extranjeras | Incorporar conversión de moneda/tipo de cambio. | **Descartada** por quedar fuera del alcance en pesos descrito en M4. | Veredicto documentado en `bitacora-m4.md`; no hay implementación de cambio de moneda. |
| M4 · descuento de stock | Usar `SET stock = stock - $1` en el motor de prueba. | **Descartada** tras observar un comportamiento incorrecto de `pg-mem`; se adoptó actualización parametrizada con comparación del stock previo. | M4 documenta la diferencia; test de stock acumulado y rollback. Commit `e9345f4` y tests en `fc1c35d`. |
| M4 · revisión IA de carrito | Validar valores negativos/no finitos, redondeo en montos grandes, exportar el tipo; rechazar decimales. | **Cuatro comentarios correctos; el de cantidades decimales se consideró incorrecto** para productos por peso; la falta de setup TypeScript se calificó discutible en ese PR. | Veredictos, argumentos y tests añadidos registrados en la tabla de code review de M4; commits `250eb50` y `8738c49`. |
| MVP · registro vendedor | Abrir registro individual y gestionar productos propios. | **Implementada y verificada localmente.** Crea identidad nueva con rol `vendedor`. | Hash `scrypt`, JWT HttpOnly; API deriva dueño desde sesión y actualiza con filtro por producto/cooperativa. Verificación de vendedor: API 27 tests, web 19 y builds pasaron el 2026-12-06 antes de ampliar roles. |
| MVP · cuenta compradora y pedidos | Permitir registro como comprador, compra a vendedor e historial privado. | **Implementada y verificada localmente.** Se creó `comprador_id` separado de la cooperativa vendedora; el carrito limita cada compra a un vendedor, siguiendo el contrato previo de una cooperativa por pedido. | API deriva el comprador de la sesión, infiere el vendedor desde los productos, descuenta stock en transacción; compradores solo listan/leen compras propias y vendedores solo pedidos destinados a su cooperativa. El catálogo comprador permite filtrar las tres cooperativas del demo mediante una consulta API paginada. El 2026-12-06 pasan `npm.cmd run check` (API 31 tests, web 22) y los builds en ambas aplicaciones. |
| M5 · README / scripts | Corregir README y añadir `lint`/`check` para API y web. | **Aceptada y verificada entonces.** | M5 registra clon limpio, comandos y cobertura de aquel estado. La verificación no representa los cambios locales actuales. |
| M5 · CI | Ejecutar chequeos de API/web en PR a `main`. | **Implementada; resultado histórico verde documentado.** | `.github/workflows/ci.yml`; M5 enlaza corrida roja intencional `47412583517` y corrida verde `47413167487`. No acreditan el commit actual ni la CI en `main` con el MVP final. |
| M5 · ensayo de CI | Cambiar temporalmente “Sin stock” por “Agotado” para provocar fallo. | **Prueba intencional aceptada como demostración de CI; código restaurado.** | Commits `af70e54` y `b1d1223`; M5 registra tests que fallaron y luego pasaron. No contar como retrabajo accidental de producto. |
| MVP · commits `4be2e9e` a `80efdcb` y trabajo local posterior | Completar UI navegable, creación y consulta de pedidos, preparación y contrato OpenAPI. | **Implementada en `mvp`; integración pendiente.** | Commits de backend/frontend y suites de pedidos. En la verificación del 2026-12-06, `npm.cmd run check` pasó con 27 tests de API y 19 de web, ambos builds pasaron. `main` sigue en `6bf02ab`. |
| Trabajo local · commit `538ee4b` | Exigir `cooperativaId` para consulta/cambio de pedido por ID y comparar el propietario en SQL. | **Guardia anterior reemplazada por sesión autenticada.** | El cliente ya no envía la cooperativa para autorizar; las consultas usan la identidad autenticada. El test incluye intentos de suplantación por query/cuerpo y acceso cruzado. |
| Trabajo local · commit `538ee4b` | Borrar resultados previos y descartar respuestas asíncronas de otra cooperativa; ajustar grillas estrechas. | **Implementada; revisión visual móvil pendiente.** | Tests de reducers para respuesta atrasada; CSS apila la grilla principal hasta 860 px. Checks actuales: web 17 tests. Commit local aún no publicado. |

## Registro de uso de IA

- **M2:** Codex ayudó a modelar entidades, contrato, estructura y validaciones en cuatro pasos; el equipo revisó y acordó la regla de cooperativa única.
- **M3:** Antigravity y la skill `nuevo-endpoint` aparecen registrados para la API de productos; se documentan cambios de dependencias, validaciones y tests.
- **M4:** La bitácora registra generación/revisión de casos borde, evaluación de code review y dos refactors separados (`f0b870b`, `c3ce1db`).
- **M5:** Se documentan CI, actualización de README y el comando `/describir-pr`. El uso efectivo del comando para crear el PR no se puede demostrar solo con el repo.
- **Trabajo local de aislamiento:** Codex implementó guardas por cooperativa, manejo de respuestas atrasadas y sus tests a pedido del usuario. El modelo de autenticación no se inventó porque el repo no lo define.

## Confirmaciones del equipo

1. Adjuntar las definiciones originales de RF1–RF5 y validar el mapeo funcional.
2. Confirmar si los estados `pendiente`/`preparado` son la regla aprobada.
3. En base PostgreSQL existente, aplicar la columna `rol`; configurar `AUTH_JWT_SECRET` estable en producción y revisar límites de frecuencia para el registro público.
4. Completar las mediciones faltantes de tiempo, calidad y retrabajo en `docs/impacto.md`.
5. Revisar en teléfono el flujo, integrar los cambios locales en PR y registrar CI verde sobre `main`.
