# Bitácora M3 · Catálogo de Feria Andina

## Herramienta usada
Antigravity (asistente de IA integrado en el repositorio local), siguiendo las reglas de `AGENTS.md` y la skill `.agents/skills/nuevo-endpoint/SKILL.md`.

## Decisiones sobre el código de la IA

### 1. Validación estricta de query params y selección de columnas en `GET /productos`
- Decisión: 🟡 ajustar
- Por qué: `AGENTS.md` exige validar los parámetros en la ruta antes de llamar al servicio y usar SQL parametrizado, además de traer únicamente las columnas que usa el frontend.
- Qué cambié: En `api/src/validaciones/productos.validaciones.ts` ajusté `parsearEnteroPositivo` para exigir dígitos estrictos (`/^\d+$/`) antes de convertir con `Number()`, evitando que cadenas vacías o espacios pasen como `0` o que entren decimales. En `api/src/servicios/productos.service.ts` fijé `SELECT id, nombre, precio, stock` con parámetros `$1`, `$2`, `$3` (descartando `SELECT *`).

### 2. Compatibilidad de dependencias en `web/package.json` con Vitest 4
- Decisión: 🟡 ajustar
- Por qué: La rama `origin/modulo1-carrito` ya fijaba `vitest@^4.0.0`. Al pedir las dependencias más nuevas sin acotar versiones, `@testing-library/jest-dom@8.0.0` pidió `vitest >= 5` y `@types/react-dom@^18.3.18` no existía en el registro.
- Qué cambié: Fijé `@testing-library/jest-dom@^6.6.3` y `@types/react@^18.3.0` / `@types/react-dom@^18.3.0` compatibles con React 18 y Vitest 4, y dejé intactos `web/src/carrito/calcularTotal.ts` y su test.

### 3. Estado global en Redux Toolkit y aislamiento de DOM/store en los tests
- Decisión: 🟡 ajustar
- Por qué: La rúbrica exige que ningún dato compartido del catálogo viva en `useState`, no usar `any`, y que los tests con Testing Library no filtren DOM ni estado entre casos cuando `globals` no está activado en Vitest.
- Qué cambié: Moví toda la carga (`estado`, `productos`, `error`) al slice `catalogo` con `createAsyncThunk`, conecté `Catalogo` con `useAppSelector` y `useAppDispatch` usando `key={producto.id}`, agregué una fábrica `crearStore()` en `web/src/store/index.ts` y configuré `afterEach(() => cleanup())` en `web/src/test/setup.ts`.

### 4. Manejador centralizado de errores `500` en Express
- Decisión: 🟢 aceptar
- Por qué: Cumple directamente `AGENTS.md` al enviar únicamente `{ "error": "Error interno del servidor" }` al cliente y registrar el error real solo en el log del servidor.
- Qué cambié: Se mantuvo el middleware de error en `api/src/app.ts` y se cubrió con un test de Supertest que verifica que un fallo simulado de PostgreSQL no filtra el mensaje interno en la respuesta JSON.

## Prueba de los tests
1. **Frontend (`web/`)**:
   - Qué rompí a propósito: Cambié `"Sin stock"` por `"Agotado"` en `web/src/catalogo/TarjetaProducto.tsx`.
   - Qué test falló: Al ejecutar `npm test` en `web/`, fallaron `TarjetaProducto > muestra "Sin stock" cuando el stock del producto es 0` y `Catalogo > muestra estado de carga y luego renderiza los productos obtenidos desde Redux` con `TestingLibraryElementError: Unable to find an element with the text: Sin stock`. Luego restauré `"Sin stock"` y los 7 tests volvieron a pasar.
2. **Backend (`api/`)**:
   - Qué rompí a propósito: Cambié la validación `numero <= 0` por `numero < 0` en `api/src/validaciones/productos.validaciones.ts` permitiendo `pagina=0`.
   - Qué test falló: Al ejecutar `npm test` en `api/`, falló `GET /productos > devuelve 400 cuando pagina es cero o negativa` con `AssertionError: expected 500 to be 400`. Luego restauré `numero <= 0` y los 6 tests volvieron a pasar.

## Lo que sumaría al AGENTS.md
- Agregar una sección `## Comandos` con `npm run typecheck` y `npm test` para `api/` y `web/`.
- Explicitar que en SQL queda prohibido `SELECT *`: siempre listar solo las columnas necesarias del contrato.
- Explicitar que las listas en React deben usar `id` de entidad como `key` y nunca el índice del array.
