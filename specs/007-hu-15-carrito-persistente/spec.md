# Spec 007 - HU-15: Carrito persistente

Estado: implementada y verificada

## Contexto y objetivo
Completar el carrito implementado en el Sprint 3 (Spec 006) para que su contenido se conserve en el navegador del cliente, con caducidad, sincronización entre pestañas y manejo seguro de errores de almacenamiento. Cubre HU-15 del Sprint 4 (Tema 1, backlog v0.5).

**Dependencias:** Spec 006 (carrito en memoria, solo `colorId` y cantidad, revalidación de disponibilidad al abrir `/carrito`). HU-16 y HU-18 completarán el checkout y la creación del pedido; esta spec incluye los comportamientos del carrito asociados al resultado de guardar un pedido.

## Usuarios
- Visitante/cliente: conserva y recupera su carrito entre recargas, cierres y pestañas del navegador, dentro de las condiciones definidas.

## Historias de usuario
- HU-15. Como cliente, quiero que mi carrito se conserve de forma confiable en mi navegador para retomar mi compra sin perderla accidentalmente.

## Definiciones
- **Persistencia del carrito:** almacenamiento en el navegador del contenido del carrito (únicamente identificador de variante `colorId` y cantidad) para recuperarlo en visitas/recargas posteriores mientras no haya caducado ni se haya eliminado.
- **Caducidad:** el carrito almacenado expira a los 7 días desde su última actualización; al detectarse caducado se trata como inexistente.
- **Sincronización entre pestañas:** cuando el carrito cambia en una pestaña del mismo navegador/origen, el contador del encabezado y el contenido del carrito se actualizan en las demás pestañas abiertas sin recargar la página.
- **Datos dañados o de versión anterior:** información almacenada que no puede leerse, no cumple la estructura esperada o corresponde a una versión no compatible del formato de guardado.
- **Almacenamiento no disponible:** situación en la que el navegador no permite persistir datos (por ejemplo, modo privado o restricciones de almacenamiento).
- **Guardado del pedido:** acción de creación/confirmación del pedido en el servidor (HU-18). "Éxito" significa que el pedido quedó guardado correctamente; "fallo" significa que no se guardó.

## Requisitos funcionales
- RF-01 (HU-15): EL SISTEMA persiste el contenido del carrito en el navegador guardando únicamente el identificador de variante (`colorId`) y la cantidad de cada línea, junto con la información necesaria para controlar versión y caducidad.
- RF-02 (HU-15): CUANDO el cliente modifica el carrito (agregar, cambiar cantidad, quitar o sincronizar/ajustar líneas), EL SISTEMA actualiza el contenido persistido para reflejar el estado vigente.
- RF-03 (HU-15): CUANDO el cliente abre la tienda o recarga la página y existe un carrito persistido válido no caducado, EL SISTEMA restaura el carrito a partir de los datos almacenados (`colorId` y cantidad) y mantiene el contador del encabezado coherente con su contenido.
- RF-04 (HU-15): SI el carrito persistido ha superado 7 días de caducidad, ENTONCES EL SISTEMA lo descarta y lo reinicia como vacío.
- RF-05 (HU-15): CUANDO el contenido del carrito cambia en una pestaña, EL SISTEMA sincroniza el contador del encabezado y el contenido del carrito en las demás pestañas abiertas del mismo origen, sin recargar la página.
- RF-06 (HU-15): CUANDO el guardado del pedido se completa con éxito, EL SISTEMA vacía el carrito (contenido y persistencia). SI el guardado del pedido falla, ENTONCES EL SISTEMA conserva el carrito sin modificaciones por ese intento fallido.
- RF-07 (HU-15): SI los datos guardados del carrito están dañados o son de una versión anterior/incompatible, ENTONCES EL SISTEMA reinicia el carrito como vacío sin mostrar errores al cliente.
- RF-08 (HU-15): SI el navegador no permite guardar datos del carrito, ENTONCES EL SISTEMA mantiene el carrito funcionando en memoria durante la sesión de página y muestra un aviso claro indicando que el carrito se perderá al cerrar la página.
- RF-09 (HU-15): EL SISTEMA obtiene los nombres, precios, marcas, fotos y disponibilidad siempre desde el servidor al consultar/revalidar el carrito, y nunca toma esos datos del almacenamiento del navegador.

## Requisitos no funcionales
- RNF-01: La persistencia y sincronización no alteran los flujos existentes de HU-13/HU-14 (agregar, límites de stock en UI, revalidación al abrir `/carrito`, totales COP, controles y avisos), salvo el comportamiento de conservación entre recargas definido en esta spec.
- RNF-02: El carrito sigue sin reservar stock; la disponibilidad y los precios se confirman de forma autoritativa en el servidor (revalidación en carrito/checkout y al crear el pedido).
- RNF-03: Los datos personales del cliente no forman parte del carrito persistido; solo se almacenan `colorId`, cantidad y metadatos técnicos mínimos (p. ej. versión y fecha de actualización/expiración).
- RNF-04: El comportamiento ante datos inválidos o almacenamiento no disponible es tolerante a fallos: la tienda sigue operativa (carrito en memoria cuando aplique) sin mostrar errores técnicos al cliente.

## Casos límite
- Carrito almacenado con antigüedad mayor a 7 días: se descarta y el carrito inicia vacío.
- Datos en almacenamiento corruptos, ilegibles o con estructura/versión no reconocida: se reinicia el carrito vacío sin errores visibles.
- Navegador sin capacidad de persistencia (p. ej. modo privado): el carrito opera en memoria y se informa que se perderá al cerrar.
- Múltiples pestañas abiertas: un cambio en una se refleja en las otras (contenido y contador) sin recarga.
- Guardado de pedido exitoso: carrito vacío y persistencia limpiada. Guardado fallido: carrito intacto.
- Carrito restaurado con variantes que cambiaron de stock o disponibilidad: la revalidación existente al abrir `/carrito` (HU-14) ajusta/retira líneas con avisos según corresponda.

## Fuera de alcance
- Implementación del checkout, cálculo/envío, creación del pedido y apertura de WhatsApp (HU-16, HU-17, HU-18), salvo exponer/soportar el vaciado del carrito ante guardado exitoso del pedido y la conservación ante fallo.
- Revalidación/ajuste de disponibilidad en momentos distintos a los ya definidos (HU-14 y flujos posteriores de checkout/servidor).
- Cuentas de cliente, sincronización entre dispositivos y reservas de stock.
- Cambios en el modelo de datos o en reglas de negocio de precios/stock/pedidos.

## Criterios de finalización
- Cumple los criterios de aceptación de HU-15.
- Existen pruebas automáticas de caducidad del carrito y de manejo de datos dañados (y versión anterior/incompatible).
- Lint, compilación y pruebas en verde; funciona en celular (360 px) y escritorio; sin secretos expuestos.
- Documentación afectada (README, specs) actualizada; cambio verificado en entorno de pruebas (DoD).

## Dudas abiertas
- Ninguna para iniciar el plan (criterios de aceptación provistos por el cliente: persistir solo `colorId` y cantidad con control de versión/caducidad 7 días, sincronización entre pestañas, vaciado en guardado exitoso/conservación en fallo, reinicio silencioso ante datos dañados o versión anterior, y modo sin persistencia con aviso y funcionamiento en memoria).
