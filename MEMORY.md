# Memoria del proyecto

## Estado actual
- Sprint 0, **Sprint 1** (HU-01–HU-04, spec 001), **Sprint 2** (HU-05,07,08,09) y **Sprint 3** (HU-10/12/31 spec 005, HU-13/14 spec 006) completados y mergeados en `main` (hasta PR #36, `ea70799`).
- **Sprint 4 Tema 1** (HU-15, spec 007, carrito persistente) en rama `feat/sprint-4-hu15-carrito-persistente`: spec/plan/tasks **completados y verificados** (T1–T6). `lint`, `build`, `test` **68/68** y verificación manual en verde (restauración/caducidad, sync entre pestañas, datos dañados/versión incompatible, revalidación con avisos, aviso sin storage, responsive, admin sin carrito/cliente en panel). **Pendiente:** commit/PR (usuario).

## Decisiones importantes
- SDD por temas/ramas/PRs: no avanzar de fase sin aprobación; cambios de requisitos primero en spec/plan/tareas/docs.
- 005: desactivar/reactivar, `products:backfill-colors` (`Único`, stock 0), `Color @@unique([productId,name])`, no quitar color con pedidos, stock atómico en `lib/stock.ts`.
- 006: carrito sin reserva; almacena solo `colorId`+cantidad (datos desde servidor). Detalle: cantidad 1..stock, suma mismo producto+color/otra línea por color, tope por stock con aviso, contador en header. `/carrito`: revalida variantes en una sola operación (`getCartVariants`) al abrir, ajusta/retira con avisos, totales COP sin envío, vacío con “Ver catálogo”, “Continuar con el pedido” deshabilitado. Pruebas puras: `tests/cart-logic.test.mjs`.
- 007 (HU-15): persistencia en navegador (`localStorage`, `relojeria-ee-cart` v1) solo `colorId`+cantidad+`updatedAt`, TTL 7 días renovado en cada cambio; `lib/cart-storage.ts` puro con `now` (`serializeCart`/`parseStoredCart`); hidratación en `CartProvider` (persistir solo tras hidratar), sync entre pestañas (`storage`), `clearCart()` para HU-18; datos dañados/expirados/versión incompatible → vacío sin error; sin storage → memoria + aviso. Avisos de revalidación se conservan (incl. carrito vacío). Pruebas puras: `tests/cart-storage.test.mjs`.
- Layout: tienda en `app/(store)` con `CartProvider`/Header(contador)/aviso/Footer; `/admin/*` sin carrito/funciones de cliente.
- Auth.js 5 beta, protección server-side; inactividad 10 min, lockout 30 min/5 intentos. `next/image` Cloudinary; tests `node --experimental-strip-types --test`. PowerShell: `npm.cmd`/`npx.cmd` (sin `&&`).

## Errores a evitar
- No implementar sin spec/plan/tasks aprobados ni ampliar alcance; no asumir librerías ni hardcodear secretos.
- No romper RF-11 (`ItemPedido.unitPrice`). No vender/descontar agotados ni stock negativo; no borrar productos; no eliminar colores con pedidos.
- No persistir nombres/precios/datos personales del carrito; no sobrescribir storage antes de hidratar; conservar avisos de revalidación al ajustar/quitar líneas.

## Pendientes
- Commit/PR de `feat/sprint-4-hu15-carrito-persistente` (HU-15, spec 007) y merge a `main` (usuario). Luego Sprint 4 T2 (HU-16/17/18) y T3 (HU-06).
- Cuentas/servicios (DB/Cloudinary/Resend/Vercel), checklist despliegue, contenido HU-30, textos legales, campos checkout, política cancelación 3 h, `npm run admin:create`.
