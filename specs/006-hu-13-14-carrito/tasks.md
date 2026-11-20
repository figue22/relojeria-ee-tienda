# Tareas 006 — HU-13 y HU-14: Carrito de compras

Estado: completada y verificada (automática y manual en verde)

Spec: `specs/006-hu-13-14-carrito/spec.md` (implementada y verificada) — Plan: `specs/006-hu-13-14-carrito/plan.md` (implementado y verificado)

- [x] **T1. Lógica pura del carrito y pruebas.** RF-03, RF-04, RF-05, RF-06, RF-12, RF-13, RF-14, RNF-03, RNF-04
  - Hecho cuando: `lib/cart.ts` define ítems almacenados `{ colorId, quantity }` (orden de incorporación) y funciones puras para agregar/sumar mismo color o crear línea nueva limitando al tope por stock (con resultado que indique limitación), actualizar cantidad (1..stock), quitar línea, contar unidades totales, calcular subtotal de línea y total; `tests/cart-logic.test.mjs` pasa con `node --test` cubriendo suma de cantidades, límite de stock y cálculo del total (y conteo).

- [x] **T2. Consulta de variantes del carrito en servidor.** RF-09, RF-11, RNF-02, RNF-04
  - Hecho cuando: `app/actions/cart.ts` expone una server action que, dada una lista de `colorId`, consulta en una sola operación la información y disponibilidad/stock actual desde BD (producto activo, datos de presentación, color, precio, stock) sin mutaciones ni reserva; las variantes inexistentes, agotadas o de producto inactivo se distinguen para ajuste/retiro.

- [x] **T3. Estado en memoria del carrito y contador en encabezado.** RF-06, RF-07, RF-08, RF-12, RF-13, RNF-04
  - Hecho cuando: `components/cart/CartProvider.tsx` mantiene en memoria solo `colorId` y cantidad (se pierde al recargar/cerrar) con operaciones de agregar/actualizar/quitar/sincronizar y conteo derivado, integrado en `app/layout.tsx`; `components/layout/Header.tsx` muestra junto a «Carrito» el contador numérico de unidades totales actualizado sin recargar.

- [x] **T4. Controles de compra en detalle y agregar al carrito.** RF-01, RF-02, RF-03, RF-04, RF-05, RF-06, RNF-01
  - Hecho cuando: el detalle permite seleccionar color y cantidad (1..stock del color seleccionado), habilita «Agregar al carrito» solo con variante disponible y cantidad válida (deshabilitado si el color está agotado) y, al agregar sin recargar, suma/crea línea sin superar stock mostrando mensaje claro si se limita al tope, actualiza el contador y muestra aviso de confirmación; la interfaz es utilizable desde 360 px.

- [x] **T5. Página de carrito: revalidación, listado y avisos.** RF-09, RF-10, RF-11, RF-15, RNF-01, RNF-02, RNF-03, RNF-04
  - Hecho cuando: `/carrito` (con `components/cart/CartPageContent.tsx`) al abrir consulta variantes en una sola operación, resuelve presentación/precio desde servidor, ajusta cantidades al stock o quita líneas sin stock/producto no disponible con avisos claros y sincroniza el estado almacenado; lista por línea foto, marca, nombre, color, precio unitario COP, cantidad, subtotal y «Quitar»; con carrito vacío muestra mensaje y botón «Ver catálogo».

- [x] **T6. Gestión de cantidades, totales y checkout deshabilitado.** RF-12, RF-13, RF-14, RF-16, RNF-01, RNF-03
  - Hecho cuando: en el carrito los botones «−» y «+» permiten valores entre 1 y el stock disponible y «Quitar» elimina la línea, recalculando al instante subtotal de línea, total (sin envío, COP) y contador sin recargar; el botón «Continuar con el pedido» se muestra visible pero deshabilitado.

- [x] **T7. Estilos responsive, documentación y verificación.** RNF-01, Criterios de finalización, DoD
  - Hecho cuando: los controles de detalle y la página de carrito son utilizables desde 360 px y en escritorio; `npm.cmd run lint`, `npm.cmd run build` y `npm.cmd test` pasan (60/60); `README.md`, `MEMORY.md` y `specs/006-hu-13-14-carrito/{spec.md,plan.md,tasks.md}` reflejan el estado real. Verificación manual del flujo (agregar con aviso/contador, revalidación y ajustes/avisos, «−/+»/«Quitar», totales COP, vacío y «Continuar con el pedido» deshabilitado) confirmada por el usuario.