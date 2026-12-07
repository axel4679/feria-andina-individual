# Cheatsheet IA · Feria Andina

## Prompts

- **Endpoint:** “Leé `AGENTS.md` y el contrato en `docs/api-productos.md` o `docs/api-pedidos.md`. Implementá [método/ruta] con tests de éxito, errores y límites; no inventes contrato.”
- **Error:** “Revisá traza y resultado esperado/real. Reproducí con un test antes de corregir; conservá sus expectativas y repetilo después.”
- **Refactor:** “Revisá usos y tests de [archivo]. Conservá resultados/errores; ejecutá checks antes y después. No agregues funcionalidad.”
- **PR:** “Compará `main...HEAD`; redactá Qué cambia, Por qué, Cómo probarlo y Riesgos usando solo evidencia del diff y scripts reales.”

## Skills: descripción y caso del repo

- `nuevo-endpoint` — crear rutas según contrato. M3 registra su uso para `GET /productos`; tests en `api/src/rutas/productos.routes.test.ts`.
- `debug-error` — reproducir y corregir con test. Caso del repo: límite 32-bit en `GET /productos` (`04153f7`); no consta que se invocara la skill.
- `refactor-seguro` — reorganizar sin cambiar comportamiento. Refactors `f0b870b` y `c3ce1db` mantuvieron tests; la bitácora no confirma invocación.
- `describir-pr` — redactar PR a `main`. M5 registra PR #1 y el comando; no confirma que se ejecutara la skill.

## Comandos existentes

Desde `api/` o `web/`: `npm ci`, `npm run check` (lint + tests), `npm test`, `npm run coverage`, `npm run build`. `npm run dev` inicia cada app. API demo: `localhost:3000`; Vite: `localhost:5173`, proxy de `/productos`, `/pedidos` y `/sesion`.

## Reglas y errores típicos

- Seguí `AGENTS.md`: TypeScript estricto sin `any`; nombres en español; validar antes del servicio; SQL con `$1`, `$2` (sin interpolación ni `SELECT *`); 500 genérico; tests por cambio; sin dependencias nuevas; no leer/escribir `.env`, cambiar carpetas ni modificar tests para ocultar fallos. Commits Conventional Commits.
- No inventes rutas: comprobá `api/src/rutas/` y `docs/openapi.yaml`. La sesión JWT HttpOnly identifica cuenta y rol; comprador ve el catálogo e historial propios, vendedor gestiona productos y pedidos de su cooperativa. El `cooperativaId` del cliente no autoriza.
- No “arregles” un test cambiando su expectativa; reproduce el bug y verifica la corrección. No afirmes clon limpio, CI verde o uso de una skill sin evidencia.
