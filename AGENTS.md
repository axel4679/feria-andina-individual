# AGENTS.md · Feria Andina (equipo)

## Stack
- Frontend: React 18 + TypeScript (modo estricto) + Redux Toolkit. Estilos con CSS Modules.
- Backend: Node + Express + PostgreSQL (librería `pg`).
- Tests: Vitest.

## Reglas
- TypeScript estricto: no usar `any`.
- Nombres de variables, funciones y componentes en español (`producto`, `pedido`, `cooperativa`).
- Validar los parámetros en la ruta antes de llamar al servicio.
- SQL siempre con parámetros (`$1`, `$2`); nunca `${}` ni concatenación.
- Los errores 500 devuelven un mensaje genérico; el detalle va al log, nunca al cliente.
- Todo cambio va con sus tests, incluidos los casos de error y los límites.
- No agregar dependencias nuevas sin avisar al equipo.
- Commits con Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`).

## Estructura de la API
Definida en `docs/api-pedidos.md`: rutas, validaciones, controladores y servicios en `api/src/`.

## Skills disponibles
Están en `.agents/skills/`: `nuevo-endpoint`, `debug-error`, `refactor-seguro` y `describir-pr`.

## No hacer
- No leer ni modificar archivos `.env`.
- No cambiar la estructura de carpetas sin acordarlo.
- No ajustar los tests para que pasen: si un test falla, se revisa el código.
