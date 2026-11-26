# Spec 018 — Ajustes visuales previos al despliegue

Estado: implementada; pendiente de PR/merge.

## Contexto y objetivo

La tienda ya tiene catálogo, pedidos, panel admin, páginas legales y «Quiénes somos». Antes del despliegue se necesitan dos ajustes visuales: que la pestaña del navegador identifique la tienda con el logo y que el bloque inferior del footer tenga el mismo ancho del bloque superior que contiene la imagen y el texto “Tiempo, estilo y confianza en cada detalle”.

El comportamiento de pedidos vencidos se conserva exactamente como está: “Vencido” es una indicación visual del panel admin para pedidos pendientes de pago cuya fecha límite pasó; el administrador decide manualmente si los marca pagados o los cancela.

## Usuarios

- Visitante: identifica la pestaña del navegador con la marca Relojería EE.
- Cliente: ve el footer alineado y consistente en móvil y escritorio.
- Administrador: conserva el flujo actual de pedidos vencidos y cancelación manual.

## Historias de usuario

- Ajuste 1. Como visitante, quiero que la pestaña del navegador muestre el logo de Relojería EE para identificar la tienda.
- Ajuste 2. Como cliente, quiero que el bloque inferior del footer tenga el mismo ancho que el bloque superior con la imagen para que la página se vea alineada.

## Definiciones

- **Bloque superior del footer:** sección con imagen de fondo y texto “Tiempo, estilo y confianza en cada detalle”.
- **Bloque inferior del footer:** sección con dirección, horario, WhatsApp y redes sociales.
- **Mismo ancho visual:** ambos bloques tienen el mismo ancho exterior en escritorio, medido sobre sus límites renderizados.

## Requisitos funcionales

- **RF-01:** EL SISTEMA muestra el logo de Relojería EE como icono de la pestaña del navegador en todas las rutas públicas y de administración.
- **RF-02:** SI existe un icono genérico anterior, ENTONCES EL SISTEMA no lo muestra en la pestaña.
- **RF-03:** EL SISTEMA muestra el bloque inferior del footer con el mismo ancho exterior que el bloque superior que contiene la imagen y el texto “Tiempo, estilo y confianza en cada detalle” en escritorio.
- **RF-04:** EL SISTEMA conserva el footer legible y sin desbordamiento horizontal desde 360 px hasta escritorio.

## Requisitos no funcionales

- **RNF-01:** No se agregan dependencias ni servicios nuevos.
- **RNF-02:** Se reutiliza el logo existente del negocio.
- **RNF-03:** La UI y la documentación siguen en español de Colombia.
- **RNF-04:** No se modifican pedidos, stock, estados, correos, WhatsApp ni datos de checkout.

## Casos límite

- El logo existente no es cuadrado: se adapta a un icono cuadrado conservando su proporción y sin recortes relevantes.
- El navegador solicita tamaños múltiples del icono: el sistema ofrece una imagen compatible para la pestaña.
- La ventana del navegador es de 360 px: el footer no genera scroll horizontal.
- La ventana del navegador es de escritorio: ambos bloques del footer comparten el mismo ancho exterior.

## Fuera de alcance

- Cambios en el vencimiento de pedidos, estados, cancelación o reposición de stock; se conserva el comportamiento vigente.
- HU-28: despliegue, cuentas, secretos de hosting y checklist de producción.
- Pasarela de pagos o cobro en línea.
- Correos, SMS o notificaciones al cliente.
- Cambios en precios, variantes, entrega o WhatsApp transaccional.
- Revisión legal final pendiente de los textos de HU-29.

## Criterios de finalización

- Spec 018 aprobada, con plan y tareas creados y aprobados.
- La pestaña del navegador muestra el logo de Relojería EE.
- El bloque inferior del footer tiene el mismo ancho exterior que el bloque superior con la imagen en escritorio.
- No hay desbordamiento horizontal en 360 px.
- `npm.cmd run lint`, `npm.cmd run build` y `npm.cmd test` en verde.
- README y MEMORY actualizados si el cambio lo requiere.
- PR revisado y mergeado a `main`.

## Dudas abiertas

- Ninguna.

## Actualización por spec 019 (2026-11-25)

- El bloque superior del footer conserva el mismo ancho exterior que el bloque inferior; su imagen ahora puede reemplazarse desde `/admin/site-images` con clave `footerFeature`.
- `/images/Imagen5.jpeg` permanece como valor predeterminado y respaldo; los RF-03/RF-04 de alineación y ausencia de desbordamiento no cambian.
