# Tareas 010 - HU-20 y HU-23: Confirmación segura y correo de respaldo

Estado: aprobado (actualizado por decisión de seguridad)
Spec: `specs/010-hu-20-23-confirmacion-correo/spec.md`
Plan: `specs/010-hu-20-23-confirmacion-correo/plan.md`

- [x] **T1. Modelo sesión/auditoría.** RF-01, RF-09
  - Hecho cuando: existe `OrderConfirmationSession` (id opaco, orderId, expiresAt, createdAt) y campos de estado/auditoría en `Order`; migración aplicada; prisma generate OK.

- [x] **T2. Servicio de sesión y DTO con pruebas.** RF-01,02,05,06,07,08,09, RNF-02,03,05
  - Hecho cuando: crear/lookup/expirar sesión opaca funciona; DTO público sin teléfono/dirección; tests cubren sesión válida, expirada, ausente, cancelado, shipping por confirmar.

- [x] **T3. Checkout crea sesión y redirige a URL limpia.** RF-01, RNF-02
  - Hecho cuando: `submitOrder` crea sesión, setea cookie HttpOnly Secure(prod) SameSite=Lax Path=/pedido/confirmacion y retorna éxito; checkout redirige a `/pedido/confirmacion`.

- [x] **T4. Página confirmación segura.** RF-02,04,05,06,07,08, RNF-01,03
  - Hecho cuando: `/pedido/confirmacion` muestra confirmación solo con sesión válida; sin sesión muestra no disponible; sin PII en HTML; cancelado muestra mensaje; 360px/escritorio.

- [x] **T5. Endpoint WhatsApp servidor.** RF-03, RNF-03
  - Hecho cuando: botón apunta a `/pedido/confirmacion/whatsapp`; endpoint valida sesión, genera mensaje HU-18 en servidor y redirige a wa.me; sin sesión responde no disponible/404 seguro.

- [x] **T6. Correo respaldo admin best-effort.** RF-10-15, RNF-03,04,05
  - Hecho cuando: envío post-persistencia con campos HU-23; omite si faltan env vars; fallo no afecta pedido; sin PII/secretos en logs; tests pasan.

- [x] **T7. Docs y verificación.** DoD`n  - Hecho cuando: README/MEMORY/spec actualizados; lint/build/test verde; verificación manual: URL limpia, cookie HttpOnly, sin PII HTML, WhatsApp redirect, no disponible sin sesión/otro navegador, correo/fallo.
