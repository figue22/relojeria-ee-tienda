# Tareas 007 — HU-15: Carrito persistente

Estado: completada y verificada

Spec: `specs/007-hu-15-carrito-persistente/spec.md` (aprobada) — Plan: `specs/007-hu-15-carrito-persistente/plan.md` (aprobado)

- [x] **T1. Persistencia pura del carrito y pruebas.** RF-01, RF-03, RF-04, RF-07, RF-09, RNF-03, RNF-04
  - Hecho cuando: `lib/cart-storage.ts` define clave/versión/TTL 7 días y funciones puras con `now` para serializar (solo `colorId` y `quantity` + versión/fecha) y parsear/validar el carrito, descartando como vacío los casos caducados (>7 días), datos dañados/ilegibles o versión incompatible sin lanzar errores; `tests/cart-storage.test.mjs` pasa con `node --test` cubriendo caducidad, datos dañados, versión anterior/incompatible y (complementaria) forma de serialización.

- [x] **T2. Hidratación, persistencia y API del carrito en memoria.** RF-01, RF-02, RF-03, RF-04, RF-06, RF-07, RF-08, RNF-01, RNF-03, RNF-04
  - Hecho cuando: `CartProvider` hidrata el estado desde almacenamiento al montar (restaurando solo si válido/no caducado, reiniciando vacío en inválido/expirado/incompatible), persiste en cada modificación tras hidratar (renovando la ventana de 7 días) sin sobrescribir antes de cargar, detecta almacenamiento no disponible operando en memoria, y expone `hydrated`, indicador de persistencia y `clearCart()` (vacía contenido y persistencia para guardado exitoso HU-18; ante fallo no se invoca).

- [x] **T3. Sincronización entre pestañas.** RF-05, RNF-01
  - Hecho cuando: ante cambios del carrito en una pestaña, las demás pestañas del mismo origen actualizan contenido y contador en memoria sin recargar (evento `storage`/parseo con `now`) sin bucles ni reprocesos innecesarios.

- [x] **T4. Revalidación y coherencia en `/carrito` con carrito persistido/sincronizado.** RF-03, RF-05, RF-09, RNF-01, RNF-02
  - Hecho cuando: `CartPageContent` espera la hidratación antes de asumir vacío, revalida variantes restauradas/sincronizadas en una sola operación contra el servidor resolviendo presentación/precio/disponibilidad desde BD (nunca desde almacenamiento) y, si llegan cambios externos, mantiene contenido/contador/avisos coherentes con los flujos de HU-14.

- [x] **T5. Aviso de almacenamiento no disponible y estilos.** RF-08, RNF-01, RNF-04
  - Hecho cuando: cuando no es posible persistir, la tienda muestra un aviso claro de que el carrito funciona en memoria y se perderá al cerrar la página; el aviso es utilizable desde 360 px y en escritorio.

- [x] **T6. Documentación y verificación.** Criterios de finalización, DoD
  - Hecho cuando: `npm.cmd run lint`, `npm.cmd run build` y `npm.cmd test` pasan; `README.md`, `MEMORY.md` y `specs/007-hu-15-carrito-persistente/{spec.md,plan.md,tasks.md}` reflejan el estado real. Verificación manual: restauración tras recarga (≤7 días), expiración, sync entre pestañas, datos dañados/versión anterior → vacío sin errores, revalidación con avisos, modo sin persistencia con aviso, responsive 360 px/escritorio, y separación de layout tienda/admin sin carrito en panel, confirmada por el usuario. Automática y manual en verde (lint/build/test 68/68). Soporte para vaciado/conservación según resultado de pedido (`clearCart`) listo para HU-18.
