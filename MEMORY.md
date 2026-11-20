# Memoria del proyecto

## Estado actual
- Sprint 0, **Sprint 1** (HU-01–HU-04, spec 001) y **Sprint 2** (HU-05,07,08,09) completados. **Sprint 3 Tema 1** (HU-10/12/31, spec 005) mergeado en `main` (PR #35, `924509f`).
- **Sprint 3 Tema 2** (HU-13/14, spec 006, carrito) en rama `feat/sprint-3-hu13-14-carrito`: spec/plan/tasks **aprobados, implementados y verificados** (T1–T7). `lint`, `build`, `test` **60/60** y verificación manual en verde. **Pendiente:** commit/PR y merge a `main` (usuario).

## Decisiones importantes
- SDD por temas/ramas/PRs: no avanzar de fase sin aprobación; cambios de requisitos primero en spec/plan/tareas/docs.
- 005: desactivar/reactivar, `products:backfill-colors` (`Único`, stock 0), `Color @@unique([productId,name])`, no quitar color con pedidos, stock atómico en `lib/stock.ts`.
- 006: carrito en memoria (se pierde al recargar; HU-15 persistencia), sin reserva; almacena solo `colorId`+cantidad (datos desde servidor). Detalle: cantidad 1..stock, suma mismo producto+color/otra línea por color, tope por stock con aviso, contador en header y confirmación sin recarga. `/carrito`: revalida variantes en una sola operación (`getCartVariants`) al abrir, ajusta/retira con avisos, «−/+»/«Quitar», totales COP sin envío, vacío con «Ver catálogo», «Continuar con el pedido» deshabilitado. Pruebas puras: `tests/cart-logic.test.mjs`.
- Auth.js 5 beta, protección server-side; inactividad 10 min, lockout 30 min/5 intentos. `next/image` Cloudinary; tests `node --experimental-strip-types --test`. PowerShell: `npm.cmd`/`npx.cmd` (sin `&&`).

## Errores a evitar
- No implementar sin spec/plan/tasks aprobados ni ampliar alcance; no asumir librerías ni hardcodear secretos.
- No romper RF-11 (`ItemPedido.unitPrice`). No vender/descontar agotados ni stock negativo; no borrar productos; no eliminar colores con pedidos.

## Pendientes
- Commit/PR de `feat/sprint-3-hu13-14-carrito` y merge a `main` (usuario). Luego Sprint 4 (HU-15+).
- Cuentas/servicios (DB/Cloudinary/Resend/Vercel), checklist despliegue, contenido HU-30, textos legales, campos checkout, política cancelación 3 h, `npm run admin:create`.