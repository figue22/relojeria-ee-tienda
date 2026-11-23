# Plan 010 - HU-20 y HU-23: Confirmación segura y correo de respaldo

Estado: aprobado (actualizado por decisión de seguridad)
Spec: `specs/010-hu-20-23-confirmacion-correo/spec.md`

## 1. Archivos y responsabilidades

| Archivo | Responsabilidad | RF |
|---|---|---|
| `prisma/schema.prisma` | Agrega `OrderConfirmationSession` (id opaco, orderId, expiresAt, createdAt) y campos auditoría/fechas estado en `Order`. | RF-01, RF-09 |
| `prisma/migrations/*` | Migración SQL para sesión y campos de estado. | RF-09 |
| `lib/orders/confirmation-session.ts` | Crear/validar/expirar sesión opaca; cookie config; lookup por sesión. | RF-01, RF-08, RF-09, RNF-02 |
| `lib/orders/get-order-confirmation.ts` | DTO público sin PII desde sesión/order. | RF-02,05,06,07,08 |
| `lib/orders/create-order.ts` | Crea pedido; retorna datos para crear sesión. | RF-01 |
| `app/actions/order.ts` | Tras guardar, crea sesión, setea cookie HttpOnly, dispara correo best-effort. | RF-01, RF-10,12,14 |
| `app/(store)/pedido/confirmacion/page.tsx` | Lee cookie, resuelve sesión, muestra confirmación o no disponible. | RF-01,02,04,05,06,07,08 |
| `app/(store)/pedido/confirmacion/whatsapp/route.ts` | Endpoint GET: valida sesión, construye mensaje HU-18 en servidor, redirige a wa.me. | RF-03, RNF-03 |
| `components/order/OrderConfirmationClient.tsx` | UI confirmación sin PII en HTML; botón a `/pedido/confirmacion/whatsapp`. | RF-02-07 |
| `components/checkout/CheckoutForm.tsx` | Redirige a `/pedido/confirmacion`. | RF-01 |
| `lib/email/admin-order-backup.ts` | Correo respaldo Resend best-effort. | RF-10-15 |
| `tests/order-confirmation-session.test.mjs` | Sesión opaca, expiración, cookie config. | RF-09, RNF-02, RNF-05 |
| `tests/order-confirmation.test.mjs` | DTO sin PII; cancelado; no disponible. | RF-06,07,08 |
| `tests/admin-order-email.test.mjs` | Contenido/omisión/fallo. | RF-10-15 |

## 2. Algoritmo

```text
submitOrder:
  result = createOrderFromCart(...)
  if !ok return error
  sessionId = createConfirmationSession(orderId, expiresAt/paymentExpiresAt cap)
  set cookie order_confirmation=<sessionId> HttpOnly; SameSite=Lax; Secure(prod); Path=/pedido/confirmacion; Max-Age short
  void sendAdminOrderBackupEmail(...).catch(log sin PII)
  return { ok:true }

GET /pedido/confirmacion:
  sessionId = cookie
  dto = getOrderConfirmationBySession(sessionId)
  if !dto -> render "confirmación no disponible"
  render OrderConfirmationClient(dto, whatsappHref="/pedido/confirmacion/whatsapp")

GET /pedido/confirmacion/whatsapp:
  sessionId = cookie
  order = getFullOrderBySession(sessionId)
  if !order -> 404/no disponible
  redirect wa.me with buildOrderWhatsAppMessage(order)
```

## 3. Decisiones

- **Sesión opaca cookie HttpOnly** (elegida): no token en URL, no PII en HTML. *Descartado:* token en URL; expone enlace sensible.
- **Endpoint WhatsApp servidor** (elegida): PII no va al HTML. *Descartado:* href wa.me con texto completo en cliente.
- **Sesión en BD con expiración** (elegida): revocable/expirable. *Descartado:* JWT en cookie; más difícil de invalidar y puede crecer.
- **TTL corto** (elegida): limita ventana; ej. min(2h, paymentExpiresAt-now). *Descartado:* sin expiración.

## 4. Verificación

- `npm.cmd run lint`, `npm.cmd run build`, `npm.cmd test`.
- Manual: checkout -> `/pedido/confirmacion` sin token en URL; botón WhatsApp redirige y abre mensaje completo; cookie HttpOnly; sin cookie/otro navegador muestra no disponible; sin PII en HTML; correo/omisión/fallo.