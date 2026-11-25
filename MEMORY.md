# Memoria del proyecto

## Estado actual
- Sprints 1-5 y HU-11 mergeados en `main`.
- **Sprint 6 HU-27 (spec 013, `feat/sprint-6-hu27-seguridad`)**: implementada. `docs/seguridad.md` con checklist/evidencia; rate limit activo 5 pedidos/hora/IP en creación de pedido (`OrderRateLimitHit`, hash HMAC no reversible, ventana rodante 60 min, antes de efectos persistentes). Lint/build/test OK (133/133); pendiente verificación manual/PR.

## Sprint 5 - Tema A (HU-20, HU-23)
- Confirmación segura: sesión opaca en cookie `HttpOnly` (`Secure` prod, `SameSite=Lax`, `Path=/pedido/confirmacion`, TTL `min(2h,paymentExpiresAt)`), URL limpia `/pedido/confirmacion`, sin token/ID sesión en URL ni PII en HTML. WhatsApp por `GET /pedido/confirmacion/whatsapp` (servidor). Correo respaldo admin Resend best-effort (`RESEND_API_KEY`, `ADMIN_NOTIFICATION_EMAIL`), omite si faltan env vars, fallo no afecta pedido.
- Modelo: `OrderConfirmationSession` + fechas/auditoría en `Order` (`paidAt`, `paidByAdminId`, `inPreparationAt`, `shippedAt`, `deliveredAt`, `canceledAt`). Migraciones dev aplicadas.

## Sprint 5 - Tema B (HU-21, HU-22, HU-19)
- Spec 011 aprobada (`specs/011-hu-21-22-19-admin-pedidos/`). Implementado: `/admin/orders` lista (sesión admin servidor, paginación 20, orden desc, filtros estado+conteos, búsqueda id/nombre/teléfono, vencido/tiempo restante, móvil tarjetas/escritorio tabla, contador pendientes nav) y `/admin/orders/[id]` detalle (cliente+WhatsApp, entrega, ítems con `unitPrice` histórico, envío/total, timeline fechas estado, acciones).
- Dominio: `lib/admin/orders.ts` + `app/admin/(panel)/orders/actions.ts`; transiciones estrictas `PENDING_PAYMENT->PAID->IN_PREPARATION->SHIPPED->DELIVERED`; `markOrderAsPaid` exige costo si envío por confirmar, recalcula total, guarda `paidAt/paidByAdminId`; `cancelAdminOrder` solo pendiente, reposición atómica stock por color aunque producto inactivo; guardas `updateMany` condicionado/transacción para concurrencia/doble clic.
- Verificación: `npm.cmd run lint` OK, `npm.cmd run build` OK, `npm.cmd test` OK (119/119). Tests: `admin-orders.test.mjs`, `admin-orders.integration.test.mjs`, `admin-orders-concurrency.test.mjs`.

## Decisiones importantes
- SDD por temas/ramas/PRs; no avanzar sin aprobación; cambios de requisitos primero en spec/plan/tasks/docs.
- Sprint 5: `SHIPPED` interno = “Enviado/Listo para recoger”; cancelar pagado fuera MVP; vencido no auto-cancela, permite pagar con advertencia; guía HU-25 fuera alcance. DoD: acción admin que cambie pedido exige sesión verificada, valida transición y tiene prueba.
- 008/010: Interrapidísimo costo “por confirmar”; checkout crea pedido atómicamente, precios desde BD, `unitPrice` histórico; confirmación por sesión opaca HttpOnly, WhatsApp por endpoint servidor, correo respaldo best-effort sin PII en logs.
- 007: carrito `localStorage` v1, solo `colorId`+cantidad+`updatedAt`, TTL 7 días. 005/006: `Color @@unique([productId,name])`, stock atómico, no vender/descontar agotado/negativo, no romper RF-11.

## Errores a evitar
- No implementar sin spec/plan/tasks aprobados ni ampliar alcance; no asumir librerías ni hardcodear secretos; no registrar PII en logs.
- No romper RF-11; no vender/descontar agotados ni stock negativo; no borrar productos/colores con pedidos; no sobrescribir storage antes de hidratar.
- Migraciones: evitar BOM/drift; imports TS en `node --test --experimental-strip-types` pueden requerir `.ts`. `getDeliveryQuote` devuelve `{ok,quote|error}`.

## Pendientes
- Verificación manual spec 011 (lista/detalle/filtros/vencido/WhatsApp/transiciones/envío por confirmar/cancelar repone stock/concurrencia 2 pestañas/sin sesión), luego commit/PR Tema B.
- Cuentas/servicios (DB/Cloudinary/Resend/Vercel), checklist despliegue, contenido HU-30, textos legales definitivos HU-29, dirección local final, política cancelación 3 h, `npm run admin:create`.
