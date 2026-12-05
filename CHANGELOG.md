# Changelog

Todos los cambios notables de **Feria Andina** se documentan en este archivo.

El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y este proyecto adhiere a [Semantic Versioning](https://semver.org/lang/es/) (`SemVer 2.0.0`).

## [Unreleased]
### Added
- `docs/cheatsheet.md` con prompts, comandos existentes, reglas del repo, errores típicos y ejemplos de uso de las skills ligados a evidencia del proyecto.

### Changed
- `GET /pedidos/{id}` y `PATCH /pedidos/{id}/estado` requieren `cooperativaId` y limitan la consulta o actualización al pedido que pertenezca a esa cooperativa; el frontend envía ese alcance, limpia resultados anteriores y descarta respuestas atrasadas al cambiar de cooperativa.
- Actualizados `README.md`, `docs/api-pedidos.md` y `docs/openapi.yaml` para reflejar el alcance por cooperativa y el límite de autorización mientras no haya autenticación.
- README ahora distingue datos demo de PostgreSQL externo, explica que los scripts no cargan `.env`, documenta los comandos actuales y enlaza los documentos de entrega. No se afirma una verificación nueva en clon limpio.
- OpenAPI documenta la limitación de autenticación del `cooperativaId` enviado por el cliente y las respuestas 500 de consulta/actualización de pedidos.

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
