# AGENTS.md — Relojería EE (tienda en línea)

Guía operativa para agentes. **Debe mantenerse siempre alineada con el backlog y la planeación vigente.**

## Fuentes de verdad (consultar antes de cambiar código o alcance)
- `README.md`: visión, alcance MVP, stack, flujo, estructura y plan de sprints.
- `Docs_Proyecto/Planeacion/Documento de Proyecto Relojeria EE v0.5.pdf`: RF/RNF, backlog HU-01–HU-31 (125 pts), criterios de aceptación, DoD, riesgos y decisiones.
- `Docs_Proyecto/Planeacion/Planeación Sprint 0 Relojeria EE v0.5.docx.pdf`: cierre Sprint 0, datos del cliente, flujo, modelo y pantallas.
- Ante conflicto o decisión nueva del cliente: **no asumir**; actualizar la planeación vigente, `README.md` y este archivo en el mismo PR/cambio.

## Estado y alcance
- **Estado:** Sprints 1-5 completados y mergeados en `main` (HU-01 a HU-23 y HU-31). Sprint 6: HU-11 (marcas), HU-25 (PR #46), HU-26 (PR #47, pruebas/CI) y HU-27 (seguridad/rate limit) mergeados; HU-29 (PR #49) mergeada con revisión legal final aprobada. HU-24 descartada por decisión del cliente: Sprint 6 cerrado; Sprint 7 en curso con HU-30 mergeada (PR #51), spec 018 mergeada (PR #52) y spec 019 mergeada (PR #53, CI en verde y QA visual 360/1280); spec 020 implementada, verificada y mergeada en `main` vía PR #54 (CI en verde) con conversión HEIC/HEIF, redimensión y límite de 4 MB (lint/build/207 pruebas y QA visual 360/1280); spec 021/HU-28 desplegada y verificada en `https://relojeria-ee-tienda.netlify.app` con headers HTTPS, login admin, pedido controlado, transiciones de estado y limpieza final; dirección, horario, presentación y Facebook confirmados; la foto de «Quiénes somos» conserva `QuienesSomos.jpeg` como valor predeterminado pero ahora es configurable desde el panel. No ampliar alcance fuera del MVP/sprint sin priorizarlo en el backlog.
- **MVP (cliente):** catálogo ~170 relojes de 16 marcas con paginación, búsqueda y filtros por marca y color; detalle con selector de color y disponibilidad por variante; carrito; checkout con datos de envío y aceptación de tratamiento de datos; confirmación con nº de pedido y botón para reenviar por WhatsApp; páginas “Quiénes somos” y legales (garantía, términos, datos personales).
- **MVP (admin):** login seguro; CRUD de productos (imagen, marca, descripción, precio) y colores con stock; gestión de marcas; gestión de pedidos con tiempo restante para pagar (3 h), cambio de estado y registro de guía solo para Interrapidísimo (la entrega elegida por el cliente no se modifica); cuentas administrativas equivalentes sin roles desde `/admin/accounts`; reemplazo de las tres imágenes del sitio desde `/admin/site-images`; detalle de pedido con foto histórica del producto y respaldo a la imagen actual. Los formularios de imagen aceptan fotos HEIC/HEIF del iPhone, las convierten/redimensionan en el navegador y validan hasta 4 MB en servidor.
- **Fuera del MVP:** pasarela de pagos en línea, cuentas/historial de clientes, cupones, reseñas, facturación electrónica, API WhatsApp Business, integración/seguimiento automático con transportadoras, reportes, registro público de administradores, roles/permisos distintos entre dueños.

## Reglas de negocio (no violar)
- **Pedido:** al confirmar, recalcular precios/total desde BD y validar stock en servidor; guardar el pedido antes de abrir WhatsApp; enviar correo de respaldo al admin.
- **Estados:** `pendiente de pago → pagado → en preparación → enviado → entregado` y `cancelado`. Plazo de pago: 3 h (`PAYMENT_TIMEOUT_HOURS`); vencido se cancela y se repone stock (propuesta MVP: cancelación manual en admin).
- **Stock:** por **color/variante**. Descontar del color elegido al crear el pedido; reponer si se cancela. No vender agotados.
- **Precios/integridad:** `ÍtemPedido` guarda el precio unitario y la URL de imagen al momento de la compra (cambios posteriores no alteran pedidos). Moneda: COP.
- **Productos:** se **desactivan**, no se borran (preservar historial).
- **Entrega (HU-17):** recogida en local (gratis); domicilio — Chinchiná gratis, Manizales $6.000, Villamaría $5.000; otras ciudades con Interrapidísimo (costo por confirmar con el negocio).
- **WhatsApp:** `NEXT_PUBLIC_WHATSAPP_NUMBER` = `573014133930`. Mensaje con productos, cantidades, envío, total y datos del cliente. HU-25 prepara además un enlace `wa.me` al cliente con pedido, entrega y guía para que el administrador lo envíe manualmente; permanece visible mientras el pedido esté enviado; no hay API de WhatsApp Business en el MVP.
- **Pagos:** sin pasarela en el MVP; verificación manual. La tienda **no recibe ni almacena datos de tarjetas**.
- **Legal:** garantía por funcionamiento (cambio por misma referencia/ajuste de diferencia, sin devolución total) según cliente; `/legales` publica garantía, términos, datos personales y devoluciones desde `lib/legal-content.ts`, con enlace del checkout a `#datos-personales`; la revisión legal final de los textos fue aprobada por el cliente (Ley 1581/2012, Ley 1480/2011).

## Modelo de datos (resumen)
- `Marca (1–N) Producto (1–N) Color[stock] (1–N) ÍtemPedido (N–1) Pedido`; además `Administrador` (múltiples cuentas equivalentes) y `SiteImage` (tres claves estables).
- **Pedido:** datos de contacto/envío, forma de entrega fija elegida en checkout y guía opcional solo para Interrapidísimo.
- **ÍtemPedido:** referencia a color, precio unitario histórico y URL de imagen histórica.
- Ajustar al esquema real en `prisma/` (HU-02) sin romper estas reglas.

## Memoria
- Al empezar, lee `MEMORY.md` para conocer el estado del proyecto y las decisiones
tomadas.
- Al terminar una tarea, actualízalo: estado actual, decisiones importantes (con su
porqué) y errores a evitar.
- Mantenlo breve (máximo ~50 líneas): resume o elimina lo que ya no aporte.
- Si algo se convierte en una regla permanente, propón moverlo a `AGENTS.md` en lugar de
dejarlo en la memoria.
- No guardes nunca datos sensibles (claves, tokens, datos personales).

## Stack y convenciones
- **App:** Next.js (App Router) + TypeScript. **BD:** PostgreSQL + Prisma (Supabase/Neon). **Auth admin:** Auth.js. **Imágenes:** Cloudinary o Supabase Storage (URL en BD). **Correos:** Resend (aviso admin; correo a cliente requiere dominio verificado). **Hosting:** Netlify plan gratuito (decisión del cliente; sustituye la recomendación previa de Vercel Pro), URL HTTPS `https://relojeria-ee-tienda.netlify.app` sin dominio propio. **CI:** GitHub Actions.
- **Estructura propuesta:** `app/` (tienda y `/admin`), `components/`, `lib/` (precios, stock, WhatsApp, correos), `prisma/`, `tests/`, `docs/`, `public/`.
- Seguir convenciones existentes del repo; no asumir librerías ausentes. No agregar comentarios salvo solicitud. Responsive desde 360 px.

## Plan y backlog (referencia)
- **Sprints (2 semanas, 125 pts):** S0 preparación; S1 base técnica y catálogo (HU-01,02,03,04); S2 auth admin, publicación y detalle con colores (HU-05,07,08,09); S3 stock por color y carrito (HU-10,12,31,13,14); S4 búsqueda, checkout y WhatsApp (HU-06,15,16,17,18); S5 confirmación y gestión de pedidos (HU-19,20,21,22,23); S6 correos, marcas, pruebas/seguridad/legal (HU-24 descartada; 25,11,26,27,29); S7 producción y “Quiénes somos” (HU-28,30), más spec 019 aprobada para cuentas admin, imágenes del sitio y fotos históricas en pedidos y spec 021 aprobada para el despliegue en Netlify.
- Antes de implementar, leer y cumplir los **criterios de aceptación** de la HU correspondiente en el Documento de Proyecto.

## Flujo de trabajo y calidad
- **Ramas:** `main` estable (solo vía PR, convención del equipo). `feat/HU-XX-descripcion`, `fix/descripcion`. Commits Conventional Commits. Enlazar HU-XX en PRs.
- **DoD:** criterios cumplidos, PR revisada/fusionada, pruebas en lógica crítica (precios, stock, permisos/pedidos), funciona en móvil/escritorio, sin secretos expuestos, verificada en entorno de pruebas, docs afectadas actualizadas.
- **Comandos (HU-01/Sprint 1):** `dev`, `build`, `start`, `lint`, `test` según `package.json`/README. Ejecutar lint/typecheck/tests relevantes cuando existan; no asumir framework.
- **CI (HU-01/HU-26):** lint, compilación y suite completa de pruebas en cada push/PR; Node 24, PostgreSQL temporal y `npx prisma migrate deploy` antes de `npm test`. No fusionar si hay pruebas omitidas en CI.

## Seguridad y configuración
- Secretos solo en `.env` (nunca versionado). Ver `.env.example`: `DATABASE_URL`, `AUTH_SECRET`, `NEXT_PUBLIC_WHATSAPP_NUMBER`, `PAYMENT_TIMEOUT_HOURS`, credenciales de imágenes, `RESEND_API_KEY`, `ADMIN_NOTIFICATION_EMAIL`.
- Contraseñas cifradas, rutas `/admin` protegidas, validación de entradas, HTTPS. Imágenes: JPG/PNG/WebP o HEIC/HEIF del iPhone convertidas en navegador, con tamaño máximo de 4 MB validado en servidor.

## Pendientes conocidos (no inventar)
- Cuentas/servicios y checklist de despliegue pendientes (Sprint 0).
- Cancelación por impago: manual vs automática a las 3 h (propuesta: manual).
- Dominio/remitente verificado opcional (habilita el correo de despacho implementado en HU-25). Sin él, no enviar correo a cliente; WhatsApp sigue siendo el canal operativo. El destinatario de avisos admin ya usa la cuenta Resend del cliente; `CUSTOMER_EMAIL_FROM` sigue opcional para correo de despacho. Campos obligatorios checkout (propuesta: nombre, teléfono, dirección; correo opcional).
- RUT/cámara de comercio sin fecha (bloquea pasarela futura).

## Mantener alineación
- Al avanzar/cerrar HUs o sprints, actualizar este archivo, `README.md` y la documentación con alcance real, comandos, estructura y decisiones.
- Toda decisión de negocio/técnica que impacte el backlog debe reflejarse en la planeación vigente y aquí.

## Reglas
- Lee `docs/constitution.md` y la spec activa (`specs/NNN-*/`) antes de tocar código. 

## Forma de trabajar
- Haz solo lo que se pide: no añadas funcionalidades por tu cuenta.
- Cambios pequeños y enfocados; no reescribas lo que ya funciona.
- Al terminar, resume qué has cambiado y cualquier decisión que deba revisar. 
