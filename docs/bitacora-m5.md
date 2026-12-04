# Bitácora M5 · Feria Andina se verifica sola

## README
- Qué falló al seguirlo en limpio: Al clonar la rama en una carpeta limpia (`scratch/prueba-readme`) y ejecutar los pasos (`cp .env.example .env`, `npm ci`, `npm run typecheck`, `npm test`, `npm run coverage`), todos los comandos pasaron (`api/` 12/12 tests con 92.24 % de cobertura y `web/` 12/12 tests con 92.45 %). Lo único que faltaba al inicio de la verificación era incluir los scripts unificados `lint` y `check`.
- Qué corregí: Se agregaron `lint` (`tsc --noEmit`) y `check` (`npm run lint && npm test`) en `api/package.json` y `web/package.json`, y se actualizó la sección de scripts de `README.md` para mantener coincidencia exacta con los paquetes reales.

## OpenAPI
- Diferencias que encontró la comparación:
  1. En `GET /productos`, el primer borrador de `docs/openapi.yaml` tenía `pagina` con `maximum: 107374184`, mientras que `api/src/validaciones/productos.validaciones.ts` define `MAX_PAGINA_VALIDA = Math.floor(2_147_483_647 / 20) + 1 = 107374183`; se corrigió a `107374183`.
  2. Se omitieron `GET /pedidos/:id` y `PATCH /pedidos/:id/estado` (diseñados en `docs/api-pedidos.md`) porque aún no existen en `api/src/rutas/pedidos.routes.ts`.
  3. Se alineó `info.version` de `docs/openapi.yaml` a `0.4.0` junto con `CHANGELOG.md`.

## PR y versión
- PR: https://github.com/axel4679/feria-andina-individual/pull/1
- Versión nueva y por qué (SemVer): `0.4.0` — incremento **MINOR** dentro del desarrollo inicial (`0.y.z`, previo a `1.0.0`) porque suma nuevas capacidades compatibles hacia atrás (`.env.example`, `docs/openapi.yaml`, scripts `lint` y `check`, comando `/describir-pr` y pipeline `.github/workflows/ci.yml`) sin introducir cambios incompatibles (`BREAKING CHANGE`).

## Pipeline
- Corrida en rojo: https://github.com/axel4679/feria-andina-individual/actions/runs/47412583517 · qué test rompí: cambié temporalmente `"Sin stock"` por `"Agotado"` en `web/src/catalogo/TarjetaProducto.tsx` (commit `af70e54`); el job `Frontend (web)` falló con 2 tests rotos en `TarjetaProducto.test.tsx` y `Catalogo.test.tsx`.
- Corrida en verde: https://github.com/axel4679/feria-andina-individual/actions/runs/47413167487 (tras restaurar `"Sin stock"` en el commit `b1d1223`; pasaron `Backend (api)` 12/12 y `Frontend (web)` 12/12).

## Automatizaciones
| Tarea | Script o IA | Por qué |
|---|---|---|
| Chequeo de tipos y tests (`lint` y `check`) | Script npm (`api/package.json`, `web/package.json`) | Es determinístico y debe devolver exactamente el mismo resultado en local y en CI. |
| Validación automática en PRs hacia `main` | CI (`.github/workflows/ci.yml`) | Bloquea cualquier cambio que rompa compilación estricta o tests antes de entrar a `main`. |
| Redacción de descripción de PR (`/describir-pr`) | Comando IA (`.agents/skills/describir-pr/SKILL.md`) | Resume `git diff` y redacta contexto, pasos de prueba y riesgos para revisión humana. |
- Lo que decidí no automatizar: La aprobación y merge del PR hacia `main`, la decisión de incremento de versión SemVer y la revisión de riesgos o cambios de contrato (requieren criterio humano).
