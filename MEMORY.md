# Memoria del proyecto

## Estado actual
- Sprints 1-5 mergeados en `main`. Sprint 6: HU-11 (PR #43), ajustes UI (PR #44), HU-27 (PR #45), HU-25 (PR #46) y HU-26 (PR #47) mergeados; HU-29 mergeada en `64b9f02` vía PR #49 con revisión legal final pendiente; HU-24 descartada por decisión del cliente: Sprint 6 cerrado; Sprint 7 en curso: HU-30 mergeada vía PR #51; spec 018 implementada y pendiente de PR para ajustes visuales previos al despliegue (favicon con logo y footer inferior al mismo ancho del bloque superior). El cliente revirtió el cambio de vencimiento automático: se conserva el comportamiento vigente (Vencido solo visual y cancelación manual).
- **HU-27 cerrada**: `docs/seguridad.md` con checklist/evidencia; rate limit 5 pedidos/hora/IP en creación de pedido (`OrderRateLimitHit`, HMAC no reversible, ventana rodante 60 min, antes de efectos persistentes). Verificación funcional backend/BD OK (5 permitidos, 6º bloqueado sin pedido/stock/correo); lint/build/test OK (133/133). Falta validación visual en navegador si se exige DoD estricto.
- **HU-26 mergeada**: rama `feat/sprint-6-hu26-pruebas-ci`; spec/plan/tasks 015 aprobados; T1-T9 completas; CI ya usa PostgreSQL temporal con migraciones y `npm test`, suite serial y guard de BD; carrito reconcilia stock 0/hidratación vía `reconcileCartItems`; pedido valida consentimiento en `createOrderFromCart` y cubre precio/delivery; stock cubre montos inválidos y reposición multi-color; lint/build/test 160/160 en verde; PR #47 mergeado en `c1d68e4` con CI en verde; Sprint 6 cerrado tras PR #49; HU-24 descartada por el cliente.
- **HU-25 mergeada**: rama `feat/sprint-6-hu25-entrega-correo`; spec/plan/tasks 014 aprobados. Entrega elegida en checkout es fija; solo Interrapidísimo muestra modal de guía en `IN_PREPARATION`/`SHIPPED`, sin cambiar `deliveryMethod`; correo best-effort solo al pasar a `SHIPPED` con remitente verificado; sin dominio se ofrece enlace `wa.me` prellenado al cliente para que el admin lo envíe manualmente y permanece mientras el estado sea `SHIPPED`. Mensajes de acciones se limpian a los 5 s o al cambiar de pedido; el enlace no depende del mensaje. No hay API de WhatsApp Business. Tests 152/152, lint/build OK; validación visual confirmada; mergeada en `main` vía PR #46.

- **HU-29 mergeada**: rama `feat/sprint-6-hu29-legales`; spec/plan/tasks 016 aprobados; T1-T8 completadas; PR #49 mergeado en `main` en `64b9f02`. `/legales` publica garantía, términos, datos personales y devoluciones desde `lib/legal-content.ts`; enlace de consentimiento apunta a `/legales#datos-personales`. Garantía literal del cliente, redacciones de términos/privacidad con referencia a Ley 1480/2011 y Ley 1581/2012; revisión legal final sigue pendiente. Verificación visual 360 px y 1280 px sin overflow; lint/build OK; tests 166/166, 0 omitidas.

- **HU-30 en curso**: rama `feat/sprint-7-hu30-quienes-somos`; spec/plan/tareas 017 aprobados. `/quienes-somos` implementado con dirección Carrera 9 bis #12-11 central - Chinchiná Caldas, horario De lunes a sábado de 9:00 a. m. a 9:00 p. m., tres párrafos de presentación, foto confirmada `QuienesSomos.jpeg`, Facebook `profile.php?id=61590861265743`, tarjeta de entrega y CTA `wa.me`. Datos en `lib/site.ts` y copys en `lib/about-content.ts`; footer alineado. Lint/build OK; tests 171/171 sin omitidas; verificación DOM 360/768/1280 sin overflow; pendiente de PR/merge. La rama también incluye los cambios documentales de cierre de Sprint 6 que no entraron en PR #50 (`765295a`).

## Sprint 5 - Tema A (HU-20, HU-23)
- Confirmación segura: sesión opaca en cookie `HttpOnly` (`Secure` prod, `SameSite=Lax`, `Path=/pedido/confirmacion`, TTL `min(2h,paymentExpiresAt)`), URL limpia `/pedido/confirmacion`, sin token/ID sesión en URL ni PII en HTML. WhatsApp por `GET /pedido/confirmacion/whatsapp` (servidor). Correo respaldo admin Resend best-effort (`RESEND_API_KEY`, `ADMIN_NOTIFICATION_EMAIL`), omite si faltan env vars, fallo no afecta pedido.
- Modelo: `OrderConfirmationSession` + fechas/auditoría en `Order` (`paidAt`, `paidByAdminId`, `inPreparationAt`, `shippedAt`, `deliveredAt`, `canceledAt`). Migraciones dev aplicadas.

## Sprint 5 - Tema B (HU-21, HU-22, HU-19)
- Spec 011 aprobada (`specs/011-hu-21-22-19-admin-pedidos/`). Implementado: `/admin/orders` lista (sesión admin servidor, paginación 20, orden desc, filtros estado+conteos, búsqueda id/nombre/teléfono, vencido/tiempo restante, móvil tarjetas/escritorio tabla, contador pendientes nav) y `/admin/orders/[id]` detalle (cliente+WhatsApp, entrega, ítems con `unitPrice` histórico, envío/total, timeline fechas estado, acciones).
- Dominio: `lib/admin/orders.ts` + `app/admin/(panel)/orders/actions.ts`; transiciones estrictas `PENDING_PAYMENT->PAID->IN_PREPARATION->SHIPPED->DELIVERED`; `markOrderAsPaid` exige costo si envío por confirmar, recalcula total, guarda `paidAt/paidByAdminId`; `cancelAdminOrder` solo pendiente, reposición atómica stock por color aunque producto inactivo; guardas `updateMany` condicionado/transacción para concurrencia/doble clic.
- Verificación: `npm.cmd run lint` OK, `npm.cmd run build` OK, `npm.cmd test` OK (119/119). Tests: `admin-orders.test.mjs`, `admin-orders.integration.test.mjs`, `admin-orders-concurrency.test.mjs`.

## Decisiones importantes
- SDD por temas/ramas/PRs; no avanzar sin aprobación; cambios de requisitos primero en spec/plan/tasks/docs.
- Cliente descartó HU-24 (correo de confirmación al crear pedido): Sprint 6 se cierra sin ella y WhatsApp sigue siendo el canal operativo; no reabrir HU-24 sin nueva decisión.
- Cliente revirtió el cambio de vencimiento automático: se conserva el comportamiento vigente (Vencido solo visual en admin; cancelación y reposición manuales).
- Sprint 5: `SHIPPED` interno = “Enviado/Listo para recoger”; cancelar pagado fuera MVP; vencido no auto-cancela, permite pagar con advertencia; guía HU-25 fuera alcance. DoD: acción admin que cambie pedido exige sesión verificada, valida transición y tiene prueba.
- 008/010: Interrapidísimo costo “por confirmar”; checkout crea pedido atómicamente, precios desde BD, `unitPrice` histórico; confirmación por sesión opaca HttpOnly, WhatsApp por endpoint servidor, correo respaldo best-effort sin PII en logs.
- 007: carrito `localStorage` v1, solo `colorId`+cantidad+`updatedAt`, TTL 7 días. 005/006: `Color @@unique([productId,name])`, stock atómico, no vender/descontar agotado/negativo, no romper RF-11.

## Errores a evitar
- No implementar sin spec/plan/tasks aprobados ni ampliar alcance; no asumir librerías ni hardcodear secretos; no registrar PII en logs.
- No romper RF-11; no vender/descontar agotados ni stock negativo; no borrar productos/colores con pedidos; no sobrescribir storage antes de hidratar.
- Migraciones: evitar BOM/drift; imports TS en `node --test --experimental-strip-types` pueden requerir `.ts`. `getDeliveryQuote` devuelve `{ok,quote|error}`.

## Pendientes
- HU-25: queda resolver nombre/configuración final de `CUSTOMER_EMAIL_FROM` si el negocio aún no tiene dominio verificado. El aviso al cliente se cubre con enlace WhatsApp prellenado sin API.
- Verificación visual pendiente: HU-27 en navegador y HU-11/UI ya mergeadas (si el equipo la exige para DoD).
- Cuentas/servicios (DB/Cloudinary/Resend/Vercel), checklist despliegue, contenido HU-30, revisión legal final de HU-29, dirección local final, política cancelación 3 h, `npm run admin:create`.
