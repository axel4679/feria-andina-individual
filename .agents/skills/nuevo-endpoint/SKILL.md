---
name: nuevo-endpoint
description: Crea un endpoint siguiendo el contrato documentado y las convenciones de la API.
---

# Nuevo endpoint

## Rol
Actuá como desarrollador backend de Feria Andina.

## Objetivo
Implementá la ruta solicitada según el contrato acordado.

## Contexto
Leé el contrato de la ruta en `docs/`, incluyendo sus parámetros de ruta, query y cuerpo, respuestas y errores. Revisá las validaciones, el servicio y los tests existentes antes de proponer cambios; usá las rutas equivalentes como referencia de estilo.

## Restricciones
Respetá el método, la ruta, los datos de entrada y las respuestas del contrato. Si falta una definición necesaria, señalala antes de implementar. Validá parámetros antes de llamar al servicio y usá SQL parametrizado. Cuando el contrato limite pedidos por `cooperativaId`, aplicá ese alcance en la consulta o actualización del servicio; no alcanza con filtrar la interfaz. Agregá un test que compruebe que una cooperativa no puede leer ni modificar un pedido ajeno. No uses `any` ni agregues dependencias.

## Formato
Mostrá los archivos modificados, los tests de éxito y error que cubren el contrato (incluida la cooperativa incorrecta cuando corresponda), cómo ejecutarlos y sus resultados. Si no pudiste correrlos, indicá el comando pendiente.
