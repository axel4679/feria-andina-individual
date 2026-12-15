# Feria Andina

Plataforma web y API para cooperativas regionales (Alkemy + Provincia de Jujuy · *AI Developer Accelerator & Professional Skills*).

## Integrantes
- [csongedyanto](https://github.com/csongedyanto)
- [FacuHere](https://github.com/FacuHere)
- [axel4679](https://github.com/axel4679)
- [KROMA-networking](https://github.com/KROMA-networking)

## Stack
- **Backend (`api/`):** Node.js, Express 5, TypeScript estricto, PostgreSQL (`pg`), Vitest + Supertest + `pg-mem`.
- **Frontend (`web/`):** React 18, TypeScript estricto, Redux Toolkit, CSS Modules con grilla adaptable a pantallas pequeñas, Vitest + Testing Library (`jsdom`).

## Estructura del proyecto
| Ruta | Descripción |
|---|---|
| `AGENTS.md` | Reglas de arquitectura, estilo y restricciones para asistentes de IA |
| `.agents/skills/` | Skills reutilizables (`nuevo-endpoint`, `debug-error`, `refactor-seguro`, `describir-pr`) |
| `api/src/` | API REST en Express (`rutas/`, `validaciones/`, `controladores/`, `servicios/`) |
| `web/src/` | Frontend (`carrito/`, `catalogo/`, `pedidos/`, `store/`) |
| `docs/` | Contratos `api-*.md` y `openapi.yaml`, plan (`plan.md`), bitácora unificada y por módulos, impacto de IA y cheatsheet |
| `.env.example` | Plantilla de variables de entorno de PostgreSQL para `api/` |

## Requisitos previos
- **Node.js** 20 o superior y **npm** 10 o superior.
- **PostgreSQL** solo si querés ejecutar consultas contra una base real; los tests de integración de `api/` corren en memoria con `pg-mem` sin requerir base externa.

## Instalación y verificación

1. Cloná el repositorio y entrá a la carpeta del proyecto:
   ```bash
   git clone https://github.com/axel4679/feria-andina-individual.git
   cd feria-andina-individual
   ```

2. Instalá dependencias y verificá el **backend (`api/`)**:
   ```bash
   cd api
   npm ci
   npm run check
   npm run coverage
   ```

3. Volvé a la raíz, instalá dependencias y verificá el **frontend (`web/`)**:
   ```bash
   cd ../web
   npm ci
   npm run check
   npm run coverage
   ```

`npm run coverage` es opcional; `npm run check` ejecuta lint y tests. Los tests de API usan `pg-mem` y no requieren PostgreSQL. Para desarrollo, iniciá `npm run dev` dentro de `api/` y, en otra terminal, `npm run dev` dentro de `web/`. La API inicia con datos demo en `http://localhost:3000` cuando no hay `PGDATABASE` ni `PGHOST`; Vite sirve en `http://localhost:5173` y redirige `/productos`, `/pedidos`, `/sesion` y `/registro` a la API. Desde el login se puede registrar una cuenta como vendedor o comprador; cada alta crea una identidad nueva, devuelve su ID y abre sesión.

`.env.example` es una plantilla de referencia para PostgreSQL. Los scripts no cargan automáticamente un archivo `.env`: para usar una base externa, configurá las variables `PG*` en el entorno del proceso antes de iniciar la API.

## Scripts disponibles

### En `api/` (`api/package.json`)
- `npm run typecheck` / `npm run lint`: valida TypeScript en modo estricto (`tsc --noEmit`).
- `npm test`: ejecuta Vitest + Supertest para registro, autenticación, productos y pedidos.
- `npm run check`: ejecuta `npm run lint && npm test` en un solo paso.
- `npm run coverage`: ejecuta los tests con reporte de cobertura V8 (`@vitest/coverage-v8`).
- `npm run generar-hash-cuenta`: genera desde una terminal interactiva una sentencia SQL para aprovisionar una cuenta; solicita la contraseña sin mostrarla.

### En `web/` (`web/package.json`)
- `npm run typecheck` / `npm run lint`: valida TypeScript en modo estricto (`tsc --noEmit`).
- `npm test`: ejecuta Vitest + Testing Library del login, carrito, catálogo y pedidos.
- `npm run check`: ejecuta `npm run lint && npm test` en un solo paso.
- `npm run coverage`: ejecuta los tests con reporte de cobertura V8 (`@vitest/coverage-v8`).

## Documentación de la API
- Especificación OpenAPI: [`docs/openapi.yaml`](docs/openapi.yaml), con registro, sesión (`POST/GET/DELETE /sesion`), catálogo, gestión de productos y pedidos. Las rutas privadas derivan identidad y rol de la cookie JWT `HttpOnly`.
- Diseño funcional de referencia: [`docs/api-productos.md`](docs/api-productos.md) y [`docs/api-pedidos.md`](docs/api-pedidos.md).
- Plan, bitácora, impacto de IA y guía rápida: [`docs/plan.md`](docs/plan.md), [`docs/bitacora.md`](docs/bitacora.md), [`docs/impacto.md`](docs/impacto.md) y [`docs/cheatsheet.md`](docs/cheatsheet.md).

En producción, configurá `AUTH_JWT_SECRET` con al menos 32 bytes aleatorios y estables. Las cuentas abiertas se guardan en `cuentas_cooperativa` con hash `scrypt` y un rol vendedor o comprador. Vendedores gestionan sus productos y reciben pedidos para su cooperativa; compradores ven el catálogo, pueden combinar filtros por cooperativa y técnica, y consultan su historial. Cada compra debe incluir productos de una sola cooperativa. En bases existentes, antes de abrir el puerto la API añade `productos.tecnica` si falta y clasifica las filas sin técnica con una regla demostrativa basada en el nombre; el usuario PostgreSQL necesita permisos `ALTER` y `UPDATE`. La migración de roles y pedidos sigue descrita en [`docs/api-pedidos.md`](docs/api-pedidos.md). Las técnicas son valores de demostración, no una verificación del origen real del producto.
