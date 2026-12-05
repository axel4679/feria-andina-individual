Bitácora M2 · Diseño de la API de pedidos
Herramienta usada
Usé Codex  para diseñar la API de pedidos de Feria Andina. Trabajé en cuatro pasos y usé las decisiones revisadas en cada uno como contexto del siguiente.
Cadena de prompts
Paso 1 · Modelo de datos
Prompt
Rol. Actuá como desarrollador backend de Feria Andina.
Objetivo. Diseñá el modelo de datos de cooperativas, productos y pedidos. Indicá qué guarda cada entidad y cómo se relaciona con las demás.
Contexto. El repo del equipo está arrancando. Para esta primera versión, suponé que un pedido se hace a una sola cooperativa y puede incluir varios de sus productos, cada uno con su cantidad.
Restricciones. Hacé el diseño en Markdown. Señalá las reglas que el equipo debe confirmar antes de definir las rutas.
Formato. Entregá una tabla con campos y relaciones, seguida de un ejemplo con dos productos en el mismo pedido.

- Qué revisé. Seguí el ejemplo de un pedido con dos bolsas de quinoa y tres frascos de miel. Cada cantidad se podía registrar en su propio ItemPedido.
- Qué corregí y por qué. La cooperativa única había empezado como un supuesto del prompt. Después de considerar el caso de productos de distintas cooperativas, mantuve esa regla y aclaré que todos los productos del pedido deben pertenecer a la cooperativa que lo recibe.
Paso 2 · Contrato de endpoints
Prompt
Actuá como desarrollador backend de Feria Andina. Diseñá el contrato para crear un pedido, consultarlo por ID y cambiar su estado. Usá el modelo aprobado: cada pedido pertenece a una cooperativa y tiene uno o más ítems con un producto y una cantidad. Todos los productos deben pertenecer a la cooperativa del pedido. Entregá una tabla con método, ruta, cuerpo, respuesta exitosa y errores. Explicá en Markdown las decisiones que el equipo debe revisar antes de avanzar.

- Qué revisé. Verifiqué que las tres rutas cubrieran la creación, la consulta y el cambio de estado. Comparé el caso de un producto de otra cooperativa (400) con el de un producto de la cooperativa correcta que tiene stock insuficiente (409).
- Qué corregí y por qué. Conservé las rutas y los códigos de la propuesta después de comprobar que distinguían esos casos. Dejé pendiente y preparado como estados propuestos para esta versión.
Paso 3 · Estructura en Express
Prompt
Actuá como desarrollador backend de Feria Andina. Usá el modelo y el contrato que definimos para POST /pedidos, GET /pedidos/:id y PATCH /pedidos/:id/estado. Proponé una estructura en Express con carpetas para rutas, controladores, servicios y validaciones. Explicá qué responsabilidad tiene cada archivo y recorré un ejemplo de creación de pedido. Entregá solo el diseño en Markdown.

- Qué revisé. Recorrí dos casos en el diseño. Una cantidad igual a cero se detecta mirando la solicitud, así que corresponde al validador. Si se piden dos unidades y queda una, el servicio necesita consultar el stock.
- Qué corregí y por qué. Conservé la división propuesta. Los dos casos ayudan a ubicar cada comprobación y el controlador queda a cargo de devolver el código HTTP del contrato.
Paso 4 · Validaciones y errores
Prompt
Actuá como desarrollador backend de Feria Andina. Usá el modelo, el contrato y la estructura en Express que revisamos. Para cada endpoint, detallá qué se valida antes de llamar al servicio, qué reglas comprueba el servicio y qué código HTTP corresponde. Mantené las respuestas del contrato y señalá las decisiones que todavía deba confirmar el equipo. Entregá una tabla en Markdown y un ejemplo de error en JSON.

- Qué revisé. Comparé la tabla de validaciones con el contrato. Revisé qué pasaría si un producto apareciera en varios ítems o si se enviara dos veces la solicitud para marcar el mismo pedido como preparado.
- Qué corregí y por qué. Dejé escrito que se suman las cantidades de cada producto antes de comprobar el stock, para que dividir la cantidad en varios ítems tampoco permita pedir más unidades de las disponibles. También documenté como propuesta que repetir preparado devuelve 200 y que enviar pendiente como destino devuelve 400.
Una decisión del equipo
Propuse que cada pedido correspondiera a una sola cooperativa, para que cada una pueda controlar su stock y preparar sus pedidos por separado. Compartí la propuesta con el equipo y acordamos mantener esa regla. Después incorporamos los cambios de la rama modulo2 a main.
Qué skill usaría más y por qué
Usaría nuevo-endpoint al convertir este diseño en código. Puedo darle el mismo contrato como referencia para cada ruta y revisar que la implementación respete los datos de entrada y las respuestas acordadas.

## Revisión posterior del alcance por cooperativa · 2026-12-05

- **Observación:** el contrato inicial consultaba y actualizaba pedidos solo por ID; eso no expresaba cómo evitar que una cooperativa opere sobre el pedido de otra.
- **Ajuste propuesto:** requerir `cooperativaId` en `GET /pedidos/:id` y `PATCH /pedidos/:id/estado`, y acotar la búsqueda o actualización por ambos IDs.
- **Veredicto:** mejora incorporada al diseño para revisión; requiere confirmación del equipo. El parámetro enviado por el cliente limita accesos cruzados accidentales, pero no reemplaza autenticación.
- **Verificación:** contrasté las entradas, errores y validaciones de ambas rutas en `docs/api-pedidos.md`; el contrato devuelve `404` cuando no hay un pedido de esa cooperativa con el ID recibido. No se ejecutaron tests porque este cambio modifica documentación de diseño, no código.
- **Skill:** amplié `nuevo-endpoint` para pedir pruebas de alcance por cooperativa en la API y aclarar que el filtro de interfaz no basta.
- **Verificación de la skill:** comparé sus restricciones y formato con el contrato actualizado; ambos exigen `cooperativaId` y un caso de acceso cruzado. No se ejecutaron tests porque solo cambiaron instrucciones y documentación.
