# Impacto de IA · Feria Andina

## Qué mide este registro

Se recopilaron las métricas que aparecen en `docs/bitacora-m2.md` a `docs/bitacora-m5.md`, los resultados de CI enlazados allí, los commits del repo y la última verificación local disponible. Las bitácoras no anotan minutos invertidos por tarea ni un registro completo de retrabajo. Por eso, esos campos figuran como **no registrados**; deben completarlos quienes participaron. Las fechas de commits no se usan como sustituto del tiempo de trabajo.

La calidad se expresa como evidencia verificable (tests, cobertura o revisión documentada), no como una puntuación subjetiva creada a posteriori. El retrabajo describe iteraciones explícitas documentadas; cuando no hay datos, no significa que haya sido cero.

## Tareas registradas

| Tarea | Tiempo dedicado | Calidad / evidencia | Retrabajo registrado |
|---|---|---|---|
| Diseño de modelo y contrato de pedidos (M2) | **No registrado.** Completar con tiempo de equipo. | Cuatro pasos de diseño documentados; la decisión de una cooperativa por pedido fue revisada y acordada por el equipo, según M2. | Una suposición inicial sobre pertenencia se hizo explícita y se mantuvo tras revisión. Duración y número de iteraciones no registrados. |
| API y catálogo por cooperativa (M3) | **No registrado.** | M3 registra validación estricta, SQL parametrizado y pruebas de productos; M4 reporta 92,24 % de cobertura total API en su medición de 12 tests. La cobertura no es exclusiva del catálogo. | Se registró incompatibilidad entre versiones de dependencias y ajuste de versiones. Tiempo y número total de intentos no registrados. |
| Carrito y cálculo del total (M1/M4) | **No registrado.** | M4 reporta `calcularTotal.ts` con 100 % de cobertura y pruebas de límites, redondeo y precios/cantidades. La suite web de aquella medición tuvo 12 tests y 92,45 % de cobertura total. | La revisión llevó a ampliar pruebas de límites; la bitácora no mide cuánto tardó ni cuenta todas las iteraciones. |
| Creación de pedidos, stock y transacciones (M2/M4) | **No registrado.** | Integración documentada para 201, 400, 404, 409 y rollback; se cubre stock exacto y cantidades repetidas que exceden stock. | Un cambio técnico documentado: se sustituyó el descuento aritmético por actualización parametrizada con comparación del stock debido a comportamiento observado en `pg-mem`. Duración no registrada. |
| Tipado, refactors y revisión de código (M3/M4) | **No registrado.** | Dos refactors identificados en commits `f0b870b` y `c3ce1db`; M4 reporta tests conservados en verde y veredictos para seis observaciones de code review. | Dos smells se refactorizaron; otros dos se diagnosticaron sin editar. No se registran horas ni el retrabajo total del equipo. |
| README, automatización y CI (M5) | **No registrado.** | M5 registra clon limpio y comandos exitosos; cobertura entonces: API 92,24 % y web 92,45 %. También enlaza una corrida verde histórica en `47413167487`. | Se provocó intencionalmente un fallo cambiando el texto “Sin stock” y luego se restauró (`af70e54`, `b1d1223`). Fue una demostración controlada de CI, no un defecto accidental. |
| Registro vendedor/comprador, gestión de productos y compra/historial | **No medido.** El tiempo de implementación/revisión debe completarlo el equipo. | Cambios locales en `mvp`: registro hash `scrypt`, roles, catálogo global filtrable para compradores, vendedor inferido desde los productos, pedidos con comprador/vendedor y vistas aisladas. `npm.cmd run check`: API 31/31 y web 22/22 el 2026-12-06; ambos builds pasaron después de estas ampliaciones. | Los checks detectaron contrato de catálogo actualizado y labels de registro renombrados; se corrigieron tests para reflejar el nuevo contrato (sin relajar condiciones). No hay duración medida ni credenciales reales creadas. |

## Conclusión

El repo muestra evidencia concreta de calidad: tests unitarios y de integración, límites de negocio, rollback transaccional, revisión registrada y una corrida histórica de CI verde. También hay ejemplos de iteración técnica y una demostración de fallo deliberado de CI.

**No hay base para afirmar cuántas horas ahorró la IA ni cuánto retrabajo total produjo.** Ninguna bitácora registra duración por tarea, y los porcentajes de cobertura no miden por sí solos calidad percibida ni esfuerzo. La conclusión cuantitativa debe esperar a que el equipo complete los tiempos reales y el retrabajo de cada tarea; no deben estimarse a partir de fechas de commits.

## Datos que debe completar el equipo

Para cada fila, agreguen:

- minutos de trabajo activo con IA y, si lo midieron, referencia comparable sin IA;
- calidad acordada por el equipo (criterio usado y quién la evaluó), además de la evidencia técnica ya listada;
- cantidad de iteraciones/retrabajos y minutos dedicados, separando errores de IA, cambios de alcance y pruebas deliberadas;
- quién registró el dato y cómo lo midió.

Hasta completar esos campos, este documento es un inventario de evidencia y una plantilla de medición; **no representa todavía una medición completa de impacto cuantitativo en cinco o más tareas**.
