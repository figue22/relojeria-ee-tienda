# Memoria del proyecto

## Estado actual
- Sprint 0–3 y **Sprint 4 T1** (HU-15, spec 007, carrito persistente) completados y mergeados en `main` (hasta PR #37, `2a338d4`).
- **Sprint 4 T2** (HU-16/17/18, checkout/entrega/pedido+WhatsApp, spec 008) en rama `feat/sprint-4-hu16-17-18-checkout-pedido`: **spec/plan/tasks T1–T9 implementadas**. T1: esquema `Order` + migración `20261121003733_add_checkout_order_fields` aplicada. T2–T5: lógica pura/BD (`lib/delivery.ts`, `lib/checkout/validation.ts`, `lib/whatsapp/order-message.ts`, `lib/orders/create-order.ts`) con tests. T6: `app/actions/order.ts` (`submitOrder`). T7–T8: `/checkout`, `/legales` provisional, confirmación `/pedido/[id]/confirmacion`, flujo WhatsApp/reintento y vaciado/ajuste de carrito. T9: estilos y docs actualizados; **lint/build/test en verde (98/98)**. Pendiente: verificación manual end-to-end en navegador y commit/PR.

## Decisiones importantes
- SDD por temas/ramas/PRs: no avanzar de fase sin aprobación; cambios de requisitos primero en spec/plan/tareas/docs.
- 007: `localStorage` (`relojeria-ee-cart` v1) solo `colorId`+cantidad+`updatedAt`, TTL 7 días; `lib/cart-storage.ts` puro con `now`; sync pestañas, `clearCart()` para éxito de pedido, sin storage→memoria+aviso; avisos revalidación conservados. Tienda en `app/(store)`, `/admin/*` sin carrito cliente.
- 008: Interrapidísimo costo “por confirmar” (total “+ envío por confirmar”), dirección local provisional (pregunta 13). Casilla de datos enlaza provisionalmente a `/legales` con texto “Política de tratamiento de datos personales” (HU-29 ajusta en Sprint 6). Checkout/pedido con revalidación autoritativa, transacción atómica, stock condicional, precios desde BD (`unitPrice` histórico), pedido creado aunque WhatsApp falle.
- 008 T1: `Order` ampliado (address/city/department/observations nullable/condicionales, `shippingCost`, `shippingCostConfirmed`, `dataConsentAcceptedAt`, `paymentExpiresAt`). Migración aplicada a BD dev (cuidado BOM en SQL; `resolve --rolled-back` + `migrate deploy`).
- 008 T2–T6: `getDeliveryQuote` devuelve `{ok,quote|error}`; `createOrderFromCart` recalcula desde BD, descuenta stock en `$transaction` (`decrementColorStock`), guarda `Order`/`OrderItem` y expiración 3h, retorna ajustes/conflicto sin persistir; `submitOrder` sin PII en logs y genera URL WhatsApp.
- 008 T7–T8: carrito → checkout habilitado con ítems, vacío redirige; formulario con validación/errores por campo y resumen dinámico; en éxito `clearCart` + confirmación provisional con reintento WhatsApp (URL reconstruida desde BD/`sessionStorage`).
- 005/006 vigentes: `Color @@unique([productId,name])`, stock atómico `lib/stock.ts`, carrito sin reserva solo `colorId`+cantidad, no vender/descontar agotados ni negativo, no romper RF-11.
- Stack: Auth.js 5 beta, protección server-side; inactividad 10 min, lockout 30 min/5 intentos. `next/image` Cloudinary; tests `node --experimental-strip-types --test`. PowerShell: `npm.cmd`/`npx.cmd` (sin `&&`).

## Errores a evitar
- No implementar sin spec/plan/tasks aprobados ni ampliar alcance; no asumir librerías ni hardcodear secretos; no registrar PII en logs.
- No romper RF-11; no vender/descontar agotados ni stock negativo; no borrar productos/colores con pedidos; no sobrescribir storage antes de hidratar.
- Migraciones: `prisma migrate dev --create-only` puede pedir reset si hay drift/historial modificado; crear SQL manual y aplicar con `migrate deploy` (cuidar UTF-8 sin BOM). Imports TS para `node --test --experimental-strip-types` pueden requerir extensión `.ts`.
- `getDeliveryQuote` devuelve `{ok,quote|error}` (no lanzar en casos esperados): usar `quoteResult.quote`. `DeliveryMethod` tipar con Prisma enum.

## Pendientes
- Verificación manual en navegador (360 px/escritorio) del flujo HU-16/17/18 (validaciones, costos/limpieza por entrega, ajustes stock/precio, no duplicados, pedido pendiente con vencimiento 3 h y aceptación, WhatsApp + reintento) y commit/PR de spec 008.
- Cuentas/servicios (DB/Cloudinary/Resend/Vercel), checklist despliegue, contenido HU-30, textos legales definitivos (HU-29), dirección local final, política cancelación 3 h, `npm run admin:create`.