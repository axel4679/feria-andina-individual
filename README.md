# Feria Andina

Plataforma web y API para cooperativas regionales (Alkemy + Provincia de Jujuy · *AI Developer Accelerator & Professional Skills*).

## Integrantes
- [csongedyanto](https://github.com/csongedyanto)
- [FacuHere](https://github.com/FacuHere)
- [axel4679](https://github.com/axel4679)
- [KROMA-networking](https://github.com/KROMA-networking)

## Stack
- **Backend (`api/`):** Node.js, Express 5, TypeScript estricto, PostgreSQL (`pg`), Vitest + Supertest + `pg-mem`.
- **Frontend (`web/`):** React 18, TypeScript estricto, Redux Toolkit, CSS Modules, Vitest + Testing Library (`jsdom`).

## Estructura del proyecto
| Ruta | Descripción |
|---|---|
| `AGENTS.md` | Reglas de arquitectura, estilo y restricciones para asistentes de IA |
| `.agents/skills/` | Skills reutilizables (`nuevo-endpoint`, `debug-error`, `refactor-seguro`) |
| `api/src/` | API REST en Express (`rutas/`, `validaciones/`, `controladores/`, `servicios/`) |
| `web/src/` | Frontend (`carrito/`, `catalogo/`, `store/`) |
| `docs/` | Diseño de APIs (`api-pedidos.md`, `api-productos.md`), contrato `openapi.yaml` y bitácoras (`bitacora-m2.md` a `m4.md`) |
| `.env.example` | Plantilla de variables de entorno de PostgreSQL para `api/` |

## Requisitos previos
- **Node.js** 20 o superior y **npm** 10 o superior.
- **PostgreSQL** solo si querés ejecutar consultas contra una base real; los tests de integración de `api/` corren en memoria con `pg-mem` sin requerir base externa.

## Instalación y verificación desde cero

1. Cloná el repositorio y entrá a la carpeta del proyecto:
   ```bash
   git clone https://github.com/axel4679/feria-andina-individual.git
   cd feria-andina-individual
   ```

2. Creá tu archivo `.env` local a partir de la plantilla (opcional para correr tests, necesario para conectar a PostgreSQL real):
   ```bash
   cp .env.example .env
   ```

3. Instalá dependencias y verificá el **backend (`api/`)**:
   ```bash
   cd api
   npm ci
   npm run typecheck
   npm test
   npm run coverage
   ```

4. Volvé a la raíz, instalá dependencias y verificá el **frontend (`web/`)**:
   ```bash
   cd ../web
   npm ci
   npm run typecheck
   npm test
   npm run coverage
   ```

## Scripts disponibles

### En `api/` (`api/package.json`)
- `npm run typecheck` / `npm run lint`: valida TypeScript en modo estricto (`tsc --noEmit`).
- `npm test`: ejecuta las suites de Vitest + Supertest (`productos.routes.test.ts` y `pedidos.routes.test.ts`).
- `npm run check`: ejecuta `npm run lint && npm test` en un solo paso.
- `npm run coverage`: ejecuta los tests con reporte de cobertura V8 (`@vitest/coverage-v8`).

### En `web/` (`web/package.json`)
- `npm run typecheck` / `npm run lint`: valida TypeScript en modo estricto (`tsc --noEmit`).
- `npm test`: ejecuta los tests de Vitest + Testing Library (`calcularTotal.test.ts`, `TarjetaProducto.test.tsx`, `Catalogo.test.tsx`).
- `npm run check`: ejecuta `npm run lint && npm test` en un solo paso.
- `npm run coverage`: ejecuta los tests con reporte de cobertura V8 (`@vitest/coverage-v8`).

## Documentación de la API
- Especificación OpenAPI: [`docs/openapi.yaml`](docs/openapi.yaml) (`GET /productos` y `POST /pedidos`).
- Diseño funcional de referencia: [`docs/api-productos.md`](docs/api-productos.md) y [`docs/api-pedidos.md`](docs/api-pedidos.md).
