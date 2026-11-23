# Spec 010 - HU-20 y HU-23: Confirmación de pedido y correo de respaldo

Estado: aprobada (actualizada por decisión de seguridad)

## Contexto y objetivo
Completar la confirmación del pedido para el cliente y agregar el correo de respaldo al administrador cuando se crea un pedido. Cubre HU-20 y HU-23 del Sprint 5 (Tema A, backlog v0.5). Reemplaza la confirmación provisional de spec 008 por una confirmación segura, sin token en URL y sin exponer datos personales sensibles.

**Dependencias:** Spec 008 (creación de pedido, WhatsApp, `paymentExpiresAt`, totales/envío). Spec 001/007 (modelo Order, carrito). HU-21/HU-22 implementarán el panel admin; el enlace de correo apunta al detalle admin futuro con ruta estable.

## Usuarios
- Cliente/visitante: ve la confirmación de su pedido recién creado en el mismo navegador/sesión.
- Administrador/negocio: recibe correo de respaldo al crearse un pedido.

## Historias de usuario
- HU-20. Como cliente, quiero una página de confirmación con mi número de pedido y un botón para enviarlo por WhatsApp si no se abrió automáticamente.
- HU-23. Como administrador, quiero recibir un correo de respaldo cuando llega un pedido nuevo, por si el cliente no envía el mensaje de WhatsApp.

## Definiciones
- **Sesión de confirmación opaca:** identificador aleatorio criptográfico, almacenado en cookie `HttpOnly`, `Secure` en producción, `SameSite=Lax`, con expiración corta; mapea a un pedido sin exponer datos del pedido en URL/HTML.
- **Confirmación no sensible:** vista que muestra solo información necesaria del pedido; no expone teléfono ni dirección completos.
- **Correo de respaldo:** notificación al administrador enviada tras guardar el pedido; su fallo no invalida el pedido.

## Requisitos funcionales

### HU-20 - Página de confirmación del pedido
- RF-01 (HU-20): CUANDO el pedido se crea exitosamente, EL SISTEMA crea una sesión de confirmación opaca, la asocia al pedido, establece la cookie HttpOnly y redirige a `/pedido/confirmacion` sin exponer tokens/IDs de sesión en la URL.
- RF-02 (HU-20): EL SISTEMA muestra en la confirmación el número de pedido, resumen (productos con cantidad/color/precio, envío y total) y la hora límite de pago en hora local legible (ej. "Tienes hasta las 4:20 p. m.").
- RF-03 (HU-20): EL SISTEMA muestra el botón "Enviar pedido por WhatsApp" que genera el mismo mensaje de HU-18 para ese pedido mediante un endpoint servidor que redirige a WhatsApp, sin exponer PII en el HTML de la confirmación.
- RF-04 (HU-20): EL SISTEMA incluye el bloque "Cómo sigue" con instrucciones breves de coordinación por WhatsApp/pago y el botón "Volver al catálogo".
- RF-05 (HU-20): SI el costo de envío está por confirmar, ENTONCES EL SISTEMA muestra el total/envío como "por confirmar" coherente con HU-18.
- RF-06 (HU-20): EL SISTEMA no muestra el estado actual del pedido como seguimiento; SI el pedido está cancelado, ENTONCES muestra "Este pedido fue cancelado".
- RF-07 (HU-20): EL SISTEMA no expone teléfono ni dirección completos del cliente en la confirmación pública.
- RF-08 (HU-20): SI no hay sesión válida de confirmación o expiró, ENTONCES EL SISTEMA muestra una respuesta clara indicando que la confirmación no está disponible en este navegador y ofrece volver al catálogo, sin filtrar datos.
- RF-09 (HU-20): EL SISTEMA genera la sesión con entropía criptográfica, la persiste con expiración, y la invalida/expira automáticamente; no registra el valor de sesión en logs.

### HU-23 - Correo de respaldo al administrador
- RF-10 (HU-23): CUANDO un pedido nuevo queda guardado exitosamente, EL SISTEMA envía un correo de respaldo al destinatario configurado en `ADMIN_NOTIFICATION_EMAIL`.
- RF-11 (HU-23): EL SISTEMA incluye en el correo: número de pedido, cliente, teléfono, forma de entrega, productos, total y enlace al detalle del pedido en el panel admin.
- RF-12 (HU-23): SI el envío de correo falla, ENTONCES EL SISTEMA no afecta el pedido creado; registra el error sin datos personales sensibles y el pedido sigue visible para flujos del sistema.
- RF-13 (HU-23): EL SISTEMA usa `RESEND_API_KEY` desde variable de entorno y no expone secretos ni datos de pago en el correo.
- RF-14 (HU-23): EL SISTEMA dispara el envío de respaldo después de persistir el pedido, con manejo best-effort/no bloqueante para no sumar latencia perceptible a la confirmación del cliente.
- RF-15 (HU-23): SI `RESEND_API_KEY` o `ADMIN_NOTIFICATION_EMAIL` no están configurados, ENTONCES EL SISTEMA omite el envío, registra advertencia operativa y no falla la creación del pedido.

## Requisitos no funcionales
- RNF-01: Confirmación usable desde 360 px y escritorio.
- RNF-02: Sin token/ID de sesión en URL; sesión opaca en cookie HttpOnly, Secure en producción, SameSite=Lax, expiración corta.
- RNF-03: No se registran PII sensible ni secretos en logs; el correo no incluye datos de pago; el HTML de confirmación no contiene PII del cliente.
- RNF-04: Fallos de correo no bloquean ni revierten pedidos; el envío es best-effort post-persistencia.
- RNF-05: Lógica crítica cubierta por pruebas automatizadas (sesión opaca/lookup/expiración, ocultamiento de PII, endpoint WhatsApp sin exponer PII en HTML, contenido de correo, fallo de correo no impide pedido).

## Casos límite
- Cookie ausente/expirada/inválida: confirmación no disponible, sin filtrar datos.
- Otro navegador/dispositivo: no muestra confirmación por ausencia de sesión.
- Pedido cancelado con sesión válida: muestra mensaje de cancelado, sin estado de seguimiento.
- Envío Interrapidísimo: total/envío “por confirmar”.
- WhatsApp: el usuario lo envía solo al pulsar el botón; el redirect servidor usa el mismo mensaje HU-18.
- Resend no configurado o falla API: pedido creado igual.

## Fuera de alcance
- Panel admin de lista/detalle/cambio de estado (HU-21/HU-22/HU-19, Tema B).
- Correo al cliente (HU-24).
- Seguimiento público del estado del pedido por URL compartible.
- Cuentas de cliente/historial.

## Criterios de finalización
- Cumple criterios funcionales HU-20 y HU-23 adaptados a seguridad por sesión opaca.
- Confirmación sin token en URL; no filtra teléfono/dirección completos ni PII en HTML.
- Correo de respaldo enviado post-persistencia; fallo no afecta pedido.
- Lint, build y test en verde; docs/spec actualizadas.

## Decisiones tomadas
- **Cambio de seguridad (aprobado por usuario)**: se reemplaza token en URL por sesión opaca en cookie HttpOnly. La confirmación es accesible solo en el navegador/sesión que creó el pedido mientras la sesión esté viva. Se prioriza seguridad de datos personales sobre URL compartible.
- WhatsApp: redirect por endpoint servidor para no exponer PII en HTML; usuario pulsa botón (sin auto-open).
- “Listo para recoger”: mantiene estado interno `SHIPPED`; etiqueta amigable en UI admin (Tema B). HU-20 solo trata cancelado.
- Auditoría: se mantienen/agregan campos de fechas de estado y `paidByAdminId` para HU-19/22.
- Correo: best-effort post-persistencia, sin PII en logs, omitido si faltan env vars.