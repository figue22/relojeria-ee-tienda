# Memoria del proyecto

## Estado actual
- Sprint 0 y **Sprint 1** (HU-01–HU-04, spec 001) y **Sprint 2** (HU-05,07,08,09) completados.
- **Sprint 3 (SDD)**: Tema 1 HU-10/12/31 (spec 005) **implementado y verificado** en `feat/sprint-3-admin-stock-colores` (T1–T8: migración unicidad color, `lib/stock.ts`, admin colores/stock/visibilidad, catálogo/detalle inactivos y “Agotado”). `lint`, `build`, `test` **50/50** y verificación manual en verde (migración aplicada; BOM corregido en migración 20261120024500). Listo para commit/PR y merge. Tema 2 HU-13/14 (spec 006) pendiente tras cerrar/mergear Tema 1.

## Decisiones importantes
- SDD por temas/ramas: Tema 1 antes de Tema 2; PRs separados, no iniciar Tema 2 sin cerrar Tema 1.
- 005: “Quitar de la tienda” con diálogo (`Cancelar` foco); inactivo “Activar” sin confirmación y por “Visible en la tienda”. `npm run products:backfill-colors` (`Único` stock 0, idempotente). `Color @@unique([productId,name])`; no quitar color con pedidos. Stock atómico condicional en `lib/stock.ts`.
- Carrito Sprint 3 en memoria navegador (localStorage HU-15), sin reserva; revalidación en carrito/checkout/servidor. Confirmar pedido: recalcular precios/stock en servidor y guardar antes de WhatsApp.
- Auth.js 5 beta, protección server-side + middleware cookie-presence. Inactividad 10 min, lockout 30 min/5 intentos. `next/image` Cloudinary; tests `node --experimental-strip-types --test`; CI en PR/push a `main`.

## Errores a evitar
- No implementar sin spec/plan/tasks aprobados ni cambiar requisitos sin actualizar docs; no pasar de fase sin aprobación.
- No usar `&&` en PowerShell; usar `npm.cmd`/`npx.cmd`. No asumir librerías/frameworks; no hardcodear secretos; no ampliar alcance fuera del MVP/sprint.
- No romper RF-11 (`ItemPedido.unitPrice` histórico). No vender/descontar agotados ni stock negativo; no borrar productos (desactivar); no eliminar colores con pedidos.

## Pendientes del usuario
- Commit/PR y merge de `feat/sprint-3-admin-stock-colores`; luego iniciar Tema 2 (HU-13/14, spec 006).
- Cuentas/servicios (DB/Cloudinary/Resend/Vercel), checklist despliegue, contenido HU-30, textos legales, campos checkout, política cancelación 3 h, `npm run admin:create`.
