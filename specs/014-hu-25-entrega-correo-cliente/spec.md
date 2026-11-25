# Spec 014 — HU-25: Registro de entrega y correo al cliente

Estado: aprobada e implementada; pendiente PR/merge

## Contexto y objetivo

HU-25 requiere que el administrador registre la forma de entrega al enviar un pedido —Interrapidísimo con número de guía o entrega propia sin guía— y que el cliente reciba un correo. El sistema ya captura la forma de entrega elegida en checkout y ya cuenta con un campo opcional de guía en el pedido, pero no expone ese registro en el panel ni envía correos al cliente.

La spec cubre el correo de despacho y la notificación al cliente por WhatsApp sin API. El correo de confirmación al crear el pedido sigue siendo HU-24 y queda fuera de alcance. Como hoy no hay dominio propio verificado, WhatsApp es el canal operativo: al guardar el registro de despacho, el sistema prepara un mensaje con el número de pedido, la forma de entrega y la guía para que el administrador lo envíe desde un enlace `wa.me`. El correo sigue siendo un apoyo best-effort si en el futuro se configura un remitente verificado, y no bloquea el despacho.

## Usuarios

- Administrador: registra la forma de entrega real y la guía cuando aplica, ve el resultado del correo y abre el enlace de WhatsApp con el mensaje listo para enviar.
- Cliente: recibe por WhatsApp (enlace preparado para el administrador) o por correo, según configuración disponible, el número de pedido, la forma de entrega y la guía si la hay.
- Negocio: conserva trazabilidad del despacho sin depender de que el cliente reenvíe el mensaje de WhatsApp.

## Historias de usuario

- HU-25. Como administrador, quiero registrar la forma de entrega al enviar un pedido (Interrapidísimo con número de guía, o entrega propia sin guía) y que el cliente reciba un correo.

## Definiciones

- **Registro de despacho:** acción administrativa que guarda el número de guía cuando corresponde y conserva la forma de entrega elegida por el cliente.
- **Entrega propia:** recogida en el local o domicilio propio del negocio; no usa guía de transportadora.
- **Correo de despacho:** correo best-effort al cliente con el número de pedido, forma de entrega y guía si existe. No es el correo de confirmación de HU-24.
- **Aviso por WhatsApp:** enlace `wa.me` al teléfono del cliente con un mensaje prellenado. El sistema prepara el enlace; el administrador pulsa Enviar en WhatsApp. No usa API de WhatsApp Business.
- **Remitente verificado:** dirección `from` configurada y aceptada por el proveedor de correo. Sin ella no se envía correo a clientes; WhatsApp sigue siendo el canal operativo.

## Requisitos funcionales

- **RF-01 (HU-25):** CUANDO un administrador abre el detalle de un pedido en `IN_PREPARATION` o `SHIPPED` cuya entrega elegida por el cliente fue `INTERRAPIDISIMO`, EL SISTEMA muestra únicamente un campo para registrar o corregir la guía.
- **RF-02 (HU-25):** CUANDO el pedido fue creado con `INTERRAPIDISIMO`, EL SISTEMA exige una guía no vacía para marcarlo como enviado.
- **RF-03 (HU-25):** CUANDO el pedido fue creado con `STORE_PICKUP` o `LOCAL_DELIVERY`, EL SISTEMA no muestra ningún campo de entrega ni de guía y permite avanzar el estado con la acción normal.
- **RF-04 (HU-25):** CUANDO se guarda una guía válida desde `IN_PREPARATION`, EL SISTEMA actualiza el pedido a `SHIPPED`, registra `shippedAt` y conserva sin cambios la forma de entrega elegida por el cliente.
- **RF-05 (HU-25):** CUANDO se corrige la guía desde `SHIPPED`, EL SISTEMA actualiza solo la guía sin cambiar `shippedAt` ni reenviar correos.
- **RF-05b (HU-25):** SI el pedido no está en `IN_PREPARATION` ni en `SHIPPED`, o si su entrega no es `INTERRAPIDISIMO`, ENTONCES EL SISTEMA rechaza el registro de guía con un mensaje claro y no modifica el pedido.
- **RF-06 (HU-25):** EL SISTEMA exige sesión válida de administrador en servidor para leer o mutar el registro de despacho.
- **RF-07 (HU-25):** SI el cliente tiene correo registrado y existe remitente verificado configurado, CUANDO el pedido pase a `SHIPPED`, EL SISTEMA envía un correo de despacho best-effort con número de pedido, forma de entrega y guía si existe.
- **RF-07b (HU-25):** CUANDO se guarda una guía o un pedido pasa a `SHIPPED`, EL SISTEMA prepara un enlace `wa.me` al teléfono del cliente con mensaje sobre número de pedido, forma de entrega y guía si existe, y lo ofrece al administrador para enviar manualmente. Mientras el pedido siga en `SHIPPED`, EL SISTEMA mantiene el enlace visible aunque desaparezcan los mensajes de las acciones.
- **RF-08 (HU-25):** SI el cliente no tiene correo o no hay remitente verificado configurado, EL SISTEMA omite el correo sin bloquear el cambio de estado. Si el teléfono del cliente es válido, el enlace de WhatsApp sigue disponible.
- **RF-09 (HU-25):** SI el envío del correo falla, EL SISTEMA no revierte el cambio de estado ni repone stock; registra el resultado sin PII y lo comunica al administrador.
- **RF-10 (HU-25):** CUANDO una acción de pedido termina, EL SISTEMA muestra el resultado en el detalle del pedido y ofrece el enlace de WhatsApp preparado cuando corresponda; el mensaje desaparece automáticamente a los 5 segundos o al cambiar de pedido, y el detalle se revalida.
- **RF-11 (HU-25):** EL SISTEMA muestra la guía guardada en el detalle del pedido cuando exista.
- **RF-12 (HU-25):** EL SISTEMA no reenvía correos automáticamente en acciones posteriores ni permite reenvío manual en esta HU.

## Requisitos no funcionales

- **RNF-01:** El acceso y la mutación se validan en servidor con la misma política de administrador usada por las acciones existentes.
- **RNF-02:** La lógica de validación del registro de despacho y del contenido del correo queda separada de la interfaz.
- **RNF-03:** No se registran secretos, tokens ni PII en logs; si se reporta un fallo de correo, solo se usa el número de pedido y el motivo técnico no sensible.
- **RNF-04:** El formulario y el resultado son legibles y utilizables desde 360 px en adelante.
- **RNF-05:** No se agregan dependencias nuevas.
- **RNF-06:** El registro de despacho no modifica precios, totales, `unitPrice` histórico, stock ni la forma de entrega elegida por el cliente.
- **RNF-07:** Los mensajes de resultado de acciones admin son temporales y se limpian al cambiar de pedido; no quedan visibles de forma permanente entre navegaciones. El enlace de WhatsApp se deriva del estado `SHIPPED` y del teléfono del cliente, no del mensaje temporal.

## Casos límite

- El pedido ya está `DELIVERED` o `CANCELED`: no se permite el formulario ni el registro.
- El pedido está `SHIPPED`: se permite corregir solo la guía de Interrapidísimo, sin cambiar `shippedAt` ni reenviar correo.
- El pedido está `PENDING_PAYMENT` o `PAID`: no se permite registrar despacho hasta pasar a `IN_PREPARATION`.
- Guía con espacios: se normaliza antes de guardar; vacío después de normalizar equivale a ausente.
- Guía duplicada o reutilizada: se guarda como texto; no se valida unicidad en MVP.
- Cliente sin correo: se guarda el despacho y se omite el correo; si tiene teléfono válido se ofrece el enlace de WhatsApp.
- Cliente sin teléfono válido: se guarda el despacho y no se ofrece enlace de WhatsApp; el administrador puede contactarlo por otro medio.
- Remitente verificado no configurado: se guarda el despacho y se omite el correo.
- Doble clic o dos pestañas: solo una transición a `SHIPPED` debe aplicar y enviar el correo.
- Correo fallido: el pedido queda enviado y se muestra aviso no bloqueante al administrador.

## Fuera de alcance

- Correo de confirmación al crear el pedido (HU-24).
- Reenvío manual o automático del correo de despacho.
- Envío automático de WhatsApp mediante API de WhatsApp Business (fuera del MVP; requiere credenciales y planeación nueva).
- Integración con transportadora o seguimiento automático.
- Cambiar la forma de entrega elegida por el cliente en cualquier momento desde el registro de despacho.
- Modificar costos de envío, totales o datos del cliente desde el registro de despacho.
- Textos legales definitivos (HU-29) y página «Quiénes somos» (HU-30).

## Criterios de finalización

- Spec 014 aprobada, con decisiones abiertas resueltas antes del plan.
- Plan y tasks 014 creados y aprobados.
- Implementación con pruebas unitarias de validación/contenido y pruebas de integración de transición/registro/correo.
- `npm.cmd run lint`, `npm.cmd run build` y `npm.cmd test` en verde.
- Verificación funcional del formulario en admin, registro de guía, enlace de WhatsApp prellenado y correo best-effort.
- README, MEMORY y documentación afectada actualizados.
- PR revisado y mergeado a `main`.

## Decisiones aprobadas

- El correo al cliente se habilita solo cuando exista remitente verificado configurado; sin él se omite, se avisa al administrador y WhatsApp sigue siendo el canal operativo.
- Para cubrir la ausencia de dominio propio, al guardar la guía el sistema prepara automáticamente un enlace `wa.me` con el mensaje listo; el administrador abre el enlace y pulsa Enviar en WhatsApp. No se usa API de WhatsApp Business ni se afirma que el mensaje fue enviado.
- La entrega elegida por el cliente es fija: el admin solo ve y completa la guía cuando esa entrega es Interrapidísimo; recogida en local y domicilio propio avanzan de estado sin formulario de entrega ni guía.
- Los mensajes de resultado de acciones admin se muestran durante 5 segundos y se limpian al navegar a otro pedido o repetir una acción. El enlace de WhatsApp del pedido enviado permanece mientras el estado sea `SHIPPED` porque se calcula desde el pedido, no desde el mensaje.
- La forma de entrega elegida por el cliente es fija; solo la guía se puede registrar o corregir mientras el pedido esté en `IN_PREPARATION` o `SHIPPED`. Se bloquea al entregar o cancelar. El correo solo se envía en la transición a `SHIPPED`.
