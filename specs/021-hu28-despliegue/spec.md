# Spec 021 — Despliegue a producción (HU-28)

Estado: aprobada; plan y tareas aprobados

## Contexto y objetivo

El MVP de Relojería EE está implementado, probado y fusionado en `main`. La HU-28 pide publicar la tienda en producción con HTTPS usando la dirección que entrega el hosting; el dominio propio queda como mejora futura. La base de datos de trabajo ya fue limpiada para que el cliente cargue su catálogo, conservando las dos cuentas administrativas y las tres imágenes del sitio.

La planeación original recomendaba Vercel Pro para uso comercial. El cliente decidió cambiar la plataforma y desplegar en el plan gratuito de Netlify, usando su URL HTTPS sin dominio propio. Esta decisión sustituye la recomendación previa y debe quedar documentada junto con las condiciones y límites vigentes del plan.

La revisión legal final de HU-29 está aprobada. El destinatario de los avisos admin ya fue cambiado por el usuario a la cuenta Resend del cliente y el envío de correos está funcionando.

## Usuarios

- Equipo: publica la tienda y verifica que el entorno productivo funcione.
- Cliente/visitante: accede a la tienda pública por HTTPS desde la URL de Netlify.
- Administrador: inicia sesión en el panel protegido y gestiona productos, marcas, colores y pedidos.
- Dueño del negocio: recibe los avisos de respaldo en la cuenta Resend configurada por el cliente.

## Historias de usuario

- HU-28. Como equipo, quiero desplegar en producción con la dirección de Netlify y HTTPS para publicar la tienda sin comprar un dominio propio.
- HU-28a. Como equipo, quiero verificar el despliegue con pruebas funcionales mínimas para confirmar que catálogo, pedido y panel admin funcionan fuera de desarrollo.
- HU-28b. Como dueño del negocio, quiero que la decisión de usar el plan gratuito quede documentada para conocer sus condiciones frente a la recomendación original.

## Definiciones

- **Producción:** entorno público conectado a la base de datos de producción, con las migraciones aplicadas y las variables de entorno necesarias configuradas.
- **URL de Netlify:** dirección HTTPS asignada por Netlify al sitio; no es un dominio propio.
- **Smoke test:** verificación funcional mínima en producción de rutas públicas, creación de pedido con WhatsApp y acceso al panel administrativo.
- **Destinatario admin actual:** correo de la cuenta Resend del cliente, configurado y verificado antes de la publicación.

## Requisitos funcionales

- **RF-01:** CUANDO el equipo ejecuta el despliegue, EL SISTEMA queda accesible públicamente en una URL HTTPS de Netlify.
- **RF-02:** SI no hay dominio propio, ENTONCES EL SISTEMA usa únicamente la URL de Netlify como dirección pública.
- **RF-03:** CUANDO se despliega a producción, EL SISTEMA tiene la base de datos de producción conectada y las migraciones aplicadas antes de aceptar pedidos.
- **RF-04:** CUANDO una persona visita la URL pública, EL SISTEMA muestra catálogo, detalle de producto, carrito, checkout, páginas legales y «Quiénes somos» sin errores de ejecución.
- **RF-05:** CUANDO un cliente confirma un pedido en producción, EL SISTEMA guarda el pedido, descuenta stock por color y genera el enlace de WhatsApp con el número configurado.
- **RF-06:** CUANDO un administrador accede a `/admin`, EL SISTEMA exige sesión válida y permite gestionar productos, marcas, colores y pedidos después de iniciar sesión.
- **RF-07:** EL SISTEMA envía avisos de respaldo al destinatario configurado en la cuenta Resend del cliente; si la configuración de correo está incompleta o falla, EL SISTEMA no afecta la creación del pedido.
- **RF-08:** CUANDO se publica, EL SISTEMA muestra los textos legales revisados y aprobados de garantía, términos, datos personales y devoluciones.
- **RF-09:** CUANDO se documenta el despliegue, EL SISTEMA deja registro de que se usa Netlify Free por decisión del cliente y que la planeación anterior recomendaba Vercel Pro para uso comercial.
- **RF-10:** CUANDO el equipo ejecuta el smoke test, EL SISTEMA pasa la verificación mínima de HTTPS, rutas públicas, pedido con WhatsApp y panel admin.

## Requisitos no funcionales

- **RNF-01:** El despliegue usa HTTPS y la URL pública no depende de un dominio propio.
- **RNF-02:** Los secretos se configuran solo en el entorno de despliegue; no se versionan ni se registran en logs, correos o documentación.
- **RNF-03:** Antes de publicar, la CI debe estar en verde con lint, compilación y suite completa de pruebas, sin pruebas omitidas.
- **RNF-04:** Antes de publicar, se revisan dependencias, configuración de seguridad y encabezados aplicables según el checklist de seguridad vigente.
- **RNF-05:** La interfaz desplegada conserva compatibilidad desde 360 px hasta escritorio.
- **RNF-06:** No se agregan dependencias, servicios ni funcionalidades nuevas fuera de la configuración y verificación del despliegue.
- **RNF-07:** La documentación de alcance y estado se actualiza en el mismo cambio que refleje el despliegue real y la decisión de hosting.
- **RNF-08:** La cuenta Resend del cliente queda como configuración operativa vigente; no se sustituye por el remitente de prueba durante este cambio.

## Casos límite

- El plan gratuito tiene límites de uso: se documentan las condiciones vigentes y se define quién decide un cambio de plan si se agotan.
- Falta alguna variable obligatoria en el entorno de despliegue: el entorno no queda listo para producción y se corrige antes de la verificación final.
- La base de datos de producción no responde: no se publica como exitoso hasta corregir la conexión y aplicar migraciones.
- Cloudinary falla: la subida de imágenes del panel no queda verificada; el resto del MVP puede publicarse si no bloquea las rutas críticas.
- Resend no envía: el pedido se guarda igual y el aviso admin queda best-effort; WhatsApp permanece como canal operativo.
- El número de WhatsApp cambia después del despliegue: requiere actualizar la variable de entorno y un nuevo despliegue.
- La URL de Netlify cambia después del despliegue: requiere revisar variables públicas y volver a verificar HTTPS.

## Fuera de alcance

- Compra o configuración de dominio propio.
- Cambio del destinatario de notificaciones admin; ya quedó configurado por el cliente antes de esta spec.
- Pasarela de pagos, cobro en línea o datos de tarjeta.
- Cuentas de clientes, historial, cupones, reseñas o facturación electrónica.
- API de WhatsApp Business o seguimiento automático de transportadoras.
- Cancelación automática por impago; se conserva el flujo manual vigente.
- Cambios funcionales en catálogo, carrito, checkout, pedidos o panel admin.
- Nueva redacción legal de los textos publicados.

## Criterios de finalización

- Spec 021 aprobada, con plan y tareas creados y aprobados.
- Sitio de Netlify creado o seleccionado y desplegado desde el repositorio oficial.
- URL HTTPS pública de Netlify verificada sin dominio propio.
- Variables de entorno de producción configuradas sin secretos en el repositorio.
- Migraciones aplicadas a la base de datos de producción.
- Smoke test de rutas públicas, pedido con WhatsApp y panel admin ejecutado en producción con resultado satisfactorio.
- CI en verde antes del despliegue y sin pruebas omitidas.
- Checklist de seguridad revisado; hallazgos bloqueantes resueltos o documentados.
- README, AGENTS y MEMORY actualizados con el despliegue real, Netlify Free y el cambio frente a la recomendación previa.
- PR revisado y mergeado a `main`.

## Dudas abiertas

- Ninguna. Decisiones confirmadas: Netlify Free sin dominio propio, revisión legal aprobada y cuenta Resend del cliente configurada.
