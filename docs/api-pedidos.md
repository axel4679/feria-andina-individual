# API de pedidos de Feria Andina

Propuesta para revisión del equipo.

## 1. Modelo de datos

| Entidad | Campos principales | Relación |
|---|---|---|
| Cooperativa | `id`, `nombre` | Tiene muchos productos y puede recibir muchos pedidos. |
| Producto | `id`, `cooperativaId`, `nombre`, `precio`, `stock` | Pertenece a una cooperativa. |
| Pedido | `id`, `cooperativaId`, `estado` | Pertenece a una cooperativa y tiene uno o más ítems. |
| ItemPedido | `id`, `pedidoId`, `productoId`, `cantidad` | Vincula el pedido con un producto y guarda la cantidad solicitada. |

Cada pedido corresponde a una sola cooperativa. Todos sus productos deben pertenecer a esa cooperativa.

## 2. Contrato de endpoints

| Método y ruta | Datos de entrada | Respuesta exitosa | Errores |
|---|---|---|---|
| `POST /pedidos` | Cuerpo con `cooperativaId` e `items`. Cada ítem lleva `productoId` y `cantidad`. | `201` con el `id` del pedido creado. | `400` por datos inválidos, pedido vacío o producto de otra cooperativa. `404` si la cooperativa o un producto no existe. `409` si falta stock. |
| `GET /pedidos/:id` | `id` en la ruta y `cooperativaId` obligatorio en query. | `200` con el pedido, su estado y sus ítems, solo si pertenece a esa cooperativa. | `400` si el ID o la cooperativa son inválidos. `404` si no existe un pedido de esa cooperativa con ese ID. |
| `PATCH /pedidos/:id/estado` | `id` en la ruta, `cooperativaId` obligatorio en query y `estado` en el cuerpo. | `200` con el pedido actualizado, solo si pertenece a esa cooperativa. | `400` si el ID, la cooperativa o el estado son inválidos. `404` si no existe un pedido de esa cooperativa con ese ID. |

## 3. Estructura en Express

| Archivo propuesto | Responsabilidad |
|---|---|
| `api/src/rutas/pedidos.routes.ts` | Registra las tres rutas y conecta sus validaciones y controladores. |
| `api/src/validaciones/pedidos.validaciones.ts` | Valida los parámetros y el cuerpo de las solicitudes. |
| `api/src/controladores/pedidos.controller.ts` | Llama al servicio y devuelve la respuesta HTTP definida en el contrato. |
| `api/src/servicios/pedidos.service.ts` | Aplica las reglas de negocio y realiza las operaciones sobre los pedidos. |

## 4. Validaciones y errores

| Endpoint | Qué se comprueba | Dónde | Código si falla |
|---|---|---|---|
| `POST /pedidos` | El cuerpo es válido, los IDs son enteros positivos, `items` tiene al menos un elemento y cada cantidad es un entero positivo. | Validaciones | `400` |
| `POST /pedidos` | La cooperativa y los productos existen. | Servicio | `404` |
| `POST /pedidos` | Todos los productos pertenecen a la cooperativa del pedido. | Servicio | `400` |
| `POST /pedidos` | Hay stock para la cantidad total solicitada de cada producto, incluso si aparece en varios ítems. | Servicio | `409` |
| `GET /pedidos/:id` | El ID y `cooperativaId` representan enteros positivos. | Validaciones | `400` |
| `GET /pedidos/:id` | El pedido pertenece a `cooperativaId`; un ID inexistente o ajeno no devuelve datos. | Servicio | `404` |
| `PATCH /pedidos/:id/estado` | El ID y `cooperativaId` representan enteros positivos y el cuerpo incluye un estado aceptado. | Validaciones | `400` |
| `PATCH /pedidos/:id/estado` | La actualización afecta únicamente un pedido de `cooperativaId`. | Servicio | `404` |

Los errores se devuelven como JSON con un campo `error`. Por ejemplo, un `409` puede devolver `{"error":"Stock insuficiente para el producto solicitado"}`.

### Alcance por cooperativa

Las consultas y actualizaciones por ID reciben `cooperativaId` como parámetro obligatorio. El servicio debe incluirlo en la condición de búsqueda o actualización, por ejemplo `WHERE id = $1 AND cooperativa_id = $2`, para que un ID de otra cooperativa produzca `404` y no exponga ni modifique ese pedido.

Este control de alcance no autentica a la cooperativa: el valor llega desde el cliente y podría ser suplantado. La autenticación y la vinculación entre sesión y cooperativa quedan pendientes de una decisión del equipo.

**Regla de estado propuesta para revisar.** El pedido se crea en `pendiente`. El `PATCH` permite marcarlo como `preparado`. Si se repite esa solicitud, devuelve `200` y el pedido sigue preparado. Enviar `pendiente` como destino devuelve `400`.
