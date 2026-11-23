# Memoria del proyecto

## Estado actual
- Sprint 0–3 y **Sprint 4 T1** (HU-15, spec 007, carrito persistente) completados y mergeados en `main` (hasta PR #37, `2a338d4`).
- **Sprint 4 T2** (HU-16/17/18, spec 008, checkout/entrega/pedido+WhatsApp) en PR #38 desde `feat/sprint-4-hu16-17-18-checkout-pedido`; verificación manual OK, lint/build/test 98/98.
- **Sprint 4 T3** (HU-06, búsqueda/filtros catálogo, spec 009) en rama `feat/sprint-4-hu06-busqueda-catalogo`: spec/plan aprobados, T1–T7 implementadas y verificación manual OK (búsqueda, filtros, limpiar, sin resultados, “Ver más”, 360px/escritorio, ajustes UI). `npm.cmd run lint/build/test` en verde (101/101). Pendiente: commit/PR.

## Decisiones importantes
- SDD por temas/ramas/PRs: no avanzar de fase sin aprobación; cambios de requisitos primero en spec/plan/tareas/docs.
- 007: `localStorage` (`relojeria-ee-cart` v1) solo `colorId`+cantidad+`updatedAt`, TTL 7 días; `lib/cart-storage.ts` puro con `now`; sync pestañas, `clearCart()` para éxito de pedido, sin storage→memoria+aviso; avisos revalidación conservados. Tienda en `app/(store)`, `/admin/*` sin carrito cliente.
- 008: Interrapidísimo costo “por confirmar” (total “+ envío por confirmar”), dirección local provisional (pregunta 13). Casilla de datos enlaza provisionalmente a `/legales` con texto “Política de tratamiento de datos personales” (HU-29 ajusta en Sprint 6). Checkout/pedido con revalidación autoritativa, transacción atómica, stock condicional, precios desde BD (`unitPrice` histórico), pedido creado aunque WhatsApp falle.
- 008 T1: `Order` ampliado (address/city/department/observations nullable/condicionales, `shippingCost`, `shippingCostConfirmed`, `dataConsentAcceptedAt`, `paymentExpiresAt`). Migración aplicada a BD dev (cuidado BOM en SQL; `resolve --rolled-back` + `migrate deploy`).
- 008 T2–T6: `getDeliveryQuote` devuelve `{ok,quote|error}`; `createOrderFromCart` recalcula desde BD, descuenta stock en `$transaction` (`decrementColorStock`), guarda `Order`/`OrderItem` y expiración 3h, retorna ajustes/conflicto sin persistir; `submitOrder` sin PII en logs y genera URL WhatsApp.
- 008 T7–T8: carrito → checkout habilitado con ítems, vacío redirige; formulario con validación/errores por campo y resumen dinámico; en éxito `clearCart` + confirmación provisional con reintento WhatsApp (URL reconstruida desde BD/`sessionStorage`).
- 009 HU-06: filtros en servidor/Prisma (no filtrar en cliente); `CatalogBrowser` reemplaza `CatalogLoadMore`; opciones de color desde nombres distintos de productos activos, orden alfabético; búsqueda por nombre de producto o marca.
- 010 HU-20/HU-23: confirmación por sesión opaca en cookie HttpOnly (URL limpia /pedido/confirmacion, sin token en URL). DTO público sin PII; WhatsApp por endpoint servidor /pedido/confirmacion/whatsapp. Correo respaldo admin post-persistencia Resend (RESEND_API_KEY, ADMIN_NOTIFICATION_EMAIL), best-effort/omisión si faltan env vars, sin PII en logs. Misma migración agregó fechas de estado y paidByAdminId para HU-19/22.
- 005/006 vigentes: `Color @@unique([productId,name])`, stock atómico `lib/stock.ts`, carrito sin reserva solo `colorId`+cantidad, no vender/descontar agotados ni negativo, no romper RF-11.
- Stack: Auth.js 5 beta, protección server-side; inactividad 10 min, lockout 30 min/5 intentos. `next/image` Cloudinary; tests `node --experimental-strip-types --test`. PowerShell: `npm.cmd`/`npx.cmd` (sin `&&`).

## Errores a evitar
- No implementar sin spec/plan/tasks aprobados ni ampliar alcance; no asumir librerías ni hardcodear secretos; no registrar PII en logs.
- No romper RF-11; no vender/descontar agotados ni stock negativo; no borrar productos/colores con pedidos; no sobrescribir storage antes de hidratar.
- Migraciones: `prisma migrate dev --create-only` puede pedir reset si hay drift/historial modificado; crear SQL manual y aplicar con `migrate deploy` (cuidar UTF-8 sin BOM). Imports TS para `node --test --experimental-strip-types` pueden requerir extensión `.ts`.
- `getDeliveryQuote` devuelve `{ok,quote|error}` (no lanzar en casos esperados): usar `quoteResult.quote`. `DeliveryMethod` tipar con Prisma enum.

## Pendientes
- Verificación manual spec 010: URL limpia, cookie HttpOnly, sin sesión/otro navegador muestra no disponible, sin PII HTML, WhatsApp redirect, cancelado, correo/omisión/fallo no bloqueante; luego commit/PR Tema A.
- Sprint 5 Tema B (HU-21/HU-22/HU-19) pendiente.
- Cuentas/servicios (DB/Cloudinary/Resend/Vercel), checklist despliegue, contenido HU-30, textos legales definitivos (HU-29), dirección local final, política cancelación 3 h, `npm run admin:create`.


