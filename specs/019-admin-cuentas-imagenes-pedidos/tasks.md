# Tareas 019 — Cuentas admin, imágenes del sitio y fotos en pedidos

Estado: aprobado; T1-T9 completas; T10 con validación local y CI en verde (PR #53), pendiente de revisión/merge

- [x] **T1. Base y aprobación.** RF-01–RF-16
  - Hecho cuando: rama `feat/sprint-7-admin-imagenes-pedidos` creada desde `main`, spec 019 aprobada y plan/tareas creados y aprobados.

- [x] **T2. Validación de cuentas administrativas.** RF-02–RF-05, RNF-02, RNF-03, RNF-07
  - Hecho cuando: existen funciones puras para normalizar email y validar credenciales, con pruebas en rojo primero y en verde después; el email duplicado no modifica cuentas.

- [x] **T3. Panel de cuentas.** RF-01, RF-02, RF-03, RF-05, RNF-01, RNF-02
  - Hecho cuando: `/admin` incluye navegación a cuentas, la lista muestra email/nombre/fecha sin contraseñas, el formulario crea una segunda cuenta con hash y `requireAdmin()` protege todas las acciones.

- [x] **T4. Migración de imagen histórica.** RF-12, RF-14, RF-15
  - Hecho cuando: Prisma tiene `OrderItem.imageUrl` opcional, la migración aplica en BD temporal y las pruebas de pedido siguen pasando sin romper `unitPrice`.

- [x] **T5. Snapshot al crear pedido.** RF-12, RF-15, RNF-07
  - Hecho cuando: `createOrderFromCart` guarda la URL de imagen vigente en cada ítem y una prueba confirma que cambiar `Product.imageUrl` después no altera el pedido.

- [x] **T6. Fotos en detalle de pedido.** RF-13, RF-14, RNF-06
  - Hecho cuando: el detalle admin muestra miniatura por producto con snapshot o fallback; la prueba de resolución cubre ambos casos y la vista no genera overflow en móvil.

- [x] **T7. Modelo y defaults de imágenes del sitio.** RF-08, RF-09, RNF-05, RNF-07
  - Hecho cuando: existen tres claves estables, valores predeterminados y validación pura de clave/archivo; las pruebas cubren clave inválida, tipo inválido y tamaño excedido.

- [x] **T8. Panel de imágenes del sitio.** RF-07, RF-10, RF-11, RNF-02, RNF-04
  - Hecho cuando: el formulario admin sube cada imagen al almacenamiento aprobado, conserva la anterior ante error/fallo y muestra mensajes claros sin secretos.

- [x] **T9. Render público y documentación.** RF-08, RF-09, RF-16, RNF-06, RNF-08
  - Hecho cuando: catálogo, footer y «Quiénes somos» renderizan la imagen configurada; README, AGENTS, MEMORY, specs 017/018 y docs reflejan cuentas múltiples, imágenes editables y foto configurable.

- [ ] **T10. Validación final y cierre.** RF-01–RF-16, DoD
  - Hecho cuando: `npm.cmd run lint`, `npm.cmd run build`, `npm.cmd test` pasan; CI con migraciones pasa; verificación visual 360/1280 es correcta; PR revisado y mergeado sin secretos ni archivos ajenos.
