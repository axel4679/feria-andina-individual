# Plan de cierre del MVP · Feria Andina

**Estado revisado:** 2026-12-04
**Rama de trabajo:** `mvp`, con commits locales preparados para PR; el upstream `mio/mvp` sigue en `80efdcb`.
**Rama base:** `main` (`6bf02ab`), antecesora de `mvp`.
**Alcance:** verificación local de API/web aprobada; los commits actuales no están publicados ni integrados.

## Estado actual

El repo implementa un catálogo por cooperativa, carrito y cálculo de total, creación transaccional de pedidos, listado de pedidos y marcado como preparados. El frontend tiene estilos adaptables: la grilla principal pasa a una columna hasta 860 px. En la última verificación local, `npm.cmd run check` pasó en `api/` (15 tests) y `web/` (17 tests). El aislamiento por consulta, protección contra respuestas atrasadas y documentación requerida están en commits locales de `mvp`, todavía no publicados ni integrados en `main`.

No se encontró una lista con las definiciones exactas de RF1–RF5 en `AGENTS.md`, `docs/`, ni en los mensajes del historial revisado. Por eso, el mapeo de catálogo, carrito, creación, consulta y preparación de pedidos es provisional y debe compararse con la consigna original.

## Pendientes concretos para la entrega

| Prioridad | Criterio | Estado observado | Siguiente paso verificable |
|---|---|---|---|
| Bloqueante | RF1–RF5 exactos | No están definidos en el repo. Los cinco flujos implementados permiten un mapeo tentativo, no confirmar cobertura literal. | Incorporar o consultar la lista original y contrastar cada RF con UI, API y tests. |
| Bloqueante | Aislamiento de cooperativas | La API compara `cooperativaId` con el pedido al consultar o actualizar por ID; tests cubren un ID de otra cooperativa. Pero ese parámetro lo aporta el cliente y se puede suplantar. No hay autenticación ni sesión asociada a una cooperativa. | Acordar el mecanismo de identidad con el equipo y derivar la cooperativa autenticada en el servidor antes de considerar el aislamiento seguro. |
| Alta | Integración en `main` | `main` apunta a `6bf02ab`; `mvp` incluye el MVP y los documentos requeridos en commits locales y está por delante de `mio/mvp`. | Publicar en el remoto acordado y revisar un PR de `mvp` a `main`; integrar solo después de revisar el diff y la autorización del equipo. |
| Alta | CI de la versión a entregar | El workflow corre en PRs a `main`. La revisión local de GitHub Actions no permitió consultar la página y no hay evidencia de una corrida para los commits locales actuales. M5 registra una corrida verde histórica que no verifica esta versión. | Tras publicar y abrir el PR, confirmar que ambos jobs pasan para su SHA; guardar el enlace exacto. |
| Alta | Prueba en celular | El CSS usa una sola columna hasta 860 px y las grillas limitan su ancho mínimo. No se hizo comprobación visual en un teléfono o emulador. | Revisar el flujo completo en un viewport móvil realista y registrar dispositivo/ancho, recorrido y resultado. |
| Alta | Impacto de IA | Las bitácoras aportan resultados de tests y algunos casos de retrabajo, pero no registran tiempo dedicado por tarea. | Completar tiempos, calidad/retrabajo faltantes en `docs/impacto.md` con datos de cada integrante/equipo. No presentar estimaciones como mediciones. |
| Media | Cheatsheet | Las skills están en `.agents/skills/`; `docs/cheatsheet.md` no aparece en el árbol revisado. | Crear y revisar una cheatsheet de una página con prompts, comandos existentes, reglas de `AGENTS.md` y errores típicos. |
| Media | Clon limpio y secretos | No se hizo clon limpio de este commit. Se comprobó que no hay `.env` real versionado y se buscaron patrones comunes de claves privadas, tokens y URLs de DB con credenciales en los archivos preparados; no hubo coincidencias. `.env.example` sí está versionado como plantilla. | Clonar el commit final en una carpeta limpia y seguir README. Repetir un análisis de secretos con la herramienta que use el equipo, sin abrir `.env`. |

## Criterios de cierre

1. Las cinco definiciones funcionales se documentan y cada una queda enlazada a su recorrido UI/API y pruebas.
2. El contrato y el README describen los endpoints y comandos que realmente existen.
3. API y web pasan `npm run check` en limpio, y la CI pasa para el PR que lleva el MVP a `main`.
4. La experiencia móvil se revisa visualmente y se registra el resultado.
5. El aislamiento por cooperativa usa una identidad validada por servidor; el `cooperativaId` de query no se trata como credencial.
6. `docs/bitacora.md`, `docs/impacto.md` y `docs/cheatsheet.md` quedan completos; el equipo confirma los datos marcados para completar.
7. Se confirma el remoto destino (el upstream actual es el repo individual; `origin` apunta al repo de equipo y tiene `pushurl no_push`), se entrega el enlace al repo acordado y a la última corrida verde de CI sobre `main`.

## Comandos de verificación disponibles

Desde cada carpeta de proyecto:

```text
npm ci
npm run check
```

Los scripts `check` ejecutan `npm run lint` y `npm test`. M5 registra además `npm run coverage`; los porcentajes históricos indicados en las bitácoras corresponden al estado de aquella medición, no automáticamente al árbol actual.
