# Tareas 014 — HU-25: Registro de entrega y correo al cliente

Estado: segundo ajuste aprobado por el cliente implementado, verificado, validado visualmente y mergeado en `main` vía PR #46

- [x] **T1. Base y contrato.** RF-01–12
  - Hecho cuando: rama `feat/sprint-6-hu25-entrega-correo` creada desde `main` actualizado; spec/plan/tasks 014 aprobados; MEMORY.md indica HU-25 en curso.

- [x] **T2. Detalle admin con guía.** RF-11
  - Hecho cuando: `AdminOrderDetail` incluye `shippingGuide`; `app/admin/(panel)/orders/[id]/page.tsx` muestra “Guía: …” solo cuando exista; sin cambios en totales ni stock.

- [x] **T3. Validación pura de guía.** RF-02,03, RNF-02,06
  - Hecho cuando: `lib/admin/shipping.ts` normaliza la guía (no vacía, máx. 100) y el servidor rechaza guías para pedidos que no son `INTERRAPIDISIMO`, sin aceptar cambios de `deliveryMethod`.

- [x] **T4. Persistencia atómica de la guía.** RF-01,03,04,05,05b,10,11, RNF-01,06
  - Hecho cuando: `recordShippingRegistration` en `lib/admin/orders.ts` exige que el pedido tenga `deliveryMethod: "INTERRAPIDISIMO"`, transiciona `IN_PREPARATION -> SHIPPED` con `updateMany` condicionado y `shippedAt`; corrige desde `SHIPPED` sin tocar `shippedAt` ni `deliveryMethod`; rechaza otros estados y conflictos; no altera `unitPrice`, total ni stock.

- [x] **T5. Correo best-effort y aviso WhatsApp.** RF-07,07b,08,09, RNF-02,03,05
  - Hecho cuando: `lib/email/customer-shipping-email.ts` construye asunto/texto/HTML con pedido, entrega y guía; usa `RESEND_API_KEY` + `CUSTOMER_EMAIL_FROM`; omite sin config o destinatario; falla sin lanzar y registra solo `orderId`/status. `lib/whatsapp/shipping-message.ts` construye mensaje y URL `wa.me` con pedido, entrega y guía, sin API nueva.

- [x] **T6. Server action protegida.** RF-01,03,06,07b,09,10, RNF-01
  - Hecho cuando: `app/admin/(panel)/orders/actions.ts` exige `requireAdmin()`, lee solo la guía de FormData, llama a `recordShippingRegistration`, envía correo solo en la transición a `SHIPPED`, revalida vistas y devuelve mensajes para guardado/omisión/fallo de correo; el enlace se deriva en la página.

- [x] **T7. Formulario y enlace en detalle admin.** RF-01,02,03,07b,09,10,11, RNF-04,07
  - Hecho cuando: `OrderStatusActions` usa avance normal sin formulario para `STORE_PICKUP`/`LOCAL_DELIVERY`; para `INTERRAPIDISIMO` muestra el modal solo de guía en `IN_PREPARATION` y “Corregir guía” en `SHIPPED`; oculta el modal en estados finales; muestra mensajes accesibles que desaparecen a los 5 segundos o al cambiar de pedido; mantiene visible el enlace de WhatsApp mientras el estado sea `SHIPPED`, calculado desde el pedido y no desde el mensaje; funciona desde 360 px.

- [x] **T8. Configuración y documentación.** RF-07,08, DoD
  - Hecho cuando: `.env.example` documenta `CUSTOMER_EMAIL_FROM`; `README.md`, `AGENTS.md` y `MEMORY.md` reflejan HU-25 implementada, configuración opcional, WhatsApp operativo y decisión de correo solo al despachar.

- [x] **T9. Pruebas unitarias, correo y WhatsApp.** RF-02,03,07,07b,08,09, RNF-02,03,05,06
  - Hecho cuando: `tests/shipping-registration.test.mjs` cubre guía vacía/larga y rechazo para entrega local/recogida y estados finales; `tests/customer-shipping-email.test.mjs` cubre contenido, sin config, sin destinatario y fallo con `fetchFn`; `tests/shipping-whatsapp.test.mjs` cubre mensaje/URL, teléfono inválido y enlace solo en `SHIPPED`.

- [x] **T10. Integración y verificación.** RF-03,04,05,05b,07b,10,11, RNF-05,07, DoD
  - Hecho cuando: `tests/shipping-registration.integration.test.mjs` cubre transición sin cambiar `deliveryMethod`, corrección, doble envío concurrente, estados finales y rechazo en entrega local/recogida; `tests/admin-orders.integration.test.mjs` cubre el rechazo de dominio a `SHIPPED` sin guía en Interrapidísimo; `npm.cmd test`, `npm.cmd run lint`, `npm.cmd run build` en verde; validación visual del modal solo para Interrapidísimo, mensaje temporal y enlace persistente registrada.
- [x] **T11. PR y merge.** DoD
  - Hecho cuando: PR #46 revisado y mergeado a `main` sin `opencode.json` ni archivos ajenos.
