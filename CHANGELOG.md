# Changelog

Todos los cambios notables de **Feria Andina** se documentan en este archivo.

El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y este proyecto adhiere a [Semantic Versioning](https://semver.org/lang/es/) (`SemVer 2.0.0`).

## [Unreleased]
### Added
- Registro abierto de cuentas vendedoras y compradoras con contraseña `scrypt`, JWT HttpOnly y una identidad nueva por alta.
- Compradores consultan el catálogo completo, realizan pedidos a una sola cooperativa por compra y consultan su historial; vendedores reciben y preparan pedidos destinados a su cooperativa.
- Filtro de catálogo para que compradores vean todas las cooperativas o elijan Quebrada, Puna o Valles; la consulta mantiene paginación del lado de la API.
- Filtro comprador por técnica de elaboración (`Artesanal`, `Tejido en telar` o `Cultivo orgánico`), combinable con cooperativa y aplicado antes de paginar en SQL; vendedores pueden clasificar sus productos al crearlos o editarlos.
- `POST /productos` y `PUT /productos/:id` para que un vendedor gestione productos de su propia cooperativa.
- `docs/cheatsheet.md` con prompts, comandos existentes, reglas del repo, errores típicos y ejemplos de uso de las skills ligados a evidencia del proyecto.

### Changed
- Las rutas privadas derivan identidad y rol del JWT; altas ignoran IDs de cuenta enviados por el cliente, las compras guardan comprador y vendedor por separado, y las ediciones de productos filtran por producto y cooperativa autenticada.
- Actualizados contratos OpenAPI y documentación de API para registro, roles, catálogo, compra e historial.
- Añadida la columna `productos.tecnica` y un backfill de demostración para productos existentes sin clasificación.
- La API completa al iniciar las técnicas de productos existentes sin clasificación con una regla explícita de demostración, conservando las técnicas ya informadas.
- Actualizados README y contratos para describir registro abierto, cuenta compradora, rutas de productos y pedidos, y aislamiento derivado de sesión.
- README ahora distingue datos demo de PostgreSQL externo, explica que los scripts no cargan `.env`, documenta los comandos actuales y enlaza los documentos de entrega. No se afirma una verificación nueva en clon limpio.
- El contrato OpenAPI incluye `POST /registro`, `POST /productos` y `PUT /productos/{id}` además de sesión, catálogo y pedidos.

## [0.4.0] - 2026-12-04
### Added
- Plantilla de variables de entorno `.env.example` para PostgreSQL en `api/` (sin secretos reales).
- Especificación `docs/openapi.yaml` (OpenAPI 3.0.3) alineada con `GET /productos` y `POST /pedidos`.
- Scripts `lint` (`tsc --noEmit`) y `check` (`npm run lint && npm test`) en `api/package.json` y `web/package.json`.
- Comando personalizado `/describir-pr` en `.agents/skills/describir-pr/SKILL.md` para redactar PRs hacia `main`.
- Workflow de CI en `.github/workflows/ci.yml` para `pull_request` hacia `main` (`permissions: contents: read`, `actions/checkout@v6`, `actions/setup-node@v7`, `npm ci`, `npm run lint` y `npm test` en `api/` y `web/`).

### Changed
- Actualización completa de `README.md` con stack, estructura real, requisitos y pasos verificados desde cero.

## [0.3.0] - 2026-12-04
### Added
- Endpoint `POST /pedidos` en `api/src/` con validaciones estrictas, transacción SQL (`BEGIN`/`COMMIT`/`ROLLBACK`), validación de cooperativa única y descuento atómico de stock acumulado.
- Tests de integración de `POST /pedidos` con Supertest y base PostgreSQL en memoria (`pg-mem`).
- Tests unitarios de casos borde y límites en `web/src/carrito/calcularTotal.test.ts` y scripts `coverage` con `@vitest/coverage-v8`.
- Bitácora de calidad pre-deploy en `docs/bitacora-m4.md` (tests, cobertura, code review y auditoría OWASP).

### Changed
- Tipado estricto de `res.locals` eliminando aserción `as` en `api/src/controladores/productos.controller.ts` y `api/src/validaciones/productos.validaciones.ts`.
- Extracción de helpers HTTP (`leerJsonSeguro` y `solicitarProductos`) en `web/src/catalogo/catalogoSlice.ts`.

### Fixed
- Validación de cota superior de enteros de 32 bits (`2_147_483_647`) en `cooperativaId` y `pagina` en `GET /productos` para evitar desbordamientos en PostgreSQL.

### Security
- Mitigación de `OWASP A10:2025 – Mishandling of Exceptional Conditions` en `GET /productos` con test de seguridad antes/después del fix y verificación sin vulnerabilidades en `npm audit`.

## [0.2.0] - 2026-12-04
### Added
- Endpoint `GET /productos` con paginación de a 20 resultados, SQL parametrizado (`$1`, `$2`, `$3`), errores `400`/`500` y 6 tests con Supertest.
- Frontend del catálogo en `web/src/catalogo/` y `web/src/store/` (Redux Toolkit `catalogoSlice`, `Catalogo`, `TarjetaProducto`, CSS Modules) con tests en Testing Library.
- Documentación `docs/api-productos.md` y `docs/bitacora-m3.md`.

## [0.1.0] - 2026-12-03
### Added
- Base inicial del repositorio, `.gitignore`, `AGENTS.md` y biblioteca inicial de skills en `.agents/skills/` (`nuevo-endpoint`, `debug-error`, `refactor-seguro`).
- Diseño de la API de pedidos en `docs/api-pedidos.md` y bitácora `docs/bitacora-m2.md`.
- Cálculo inicial del carrito (`web/src/carrito/calcularTotal.ts`) y sus primeros tests en Vitest.
