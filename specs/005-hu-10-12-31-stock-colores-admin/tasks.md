# Tareas 005 — HU-10, HU-12 y HU-31: Gestión de colores, stock por variante y desactivación de productos

Estado: completada y verificada (automática y manual en verde)

Spec: `specs/005-hu-10-12-31-stock-colores-admin/spec.md` (aprobada) · Plan: `specs/005-hu-10-12-31-stock-colores-admin/plan.md` (aprobado)

- [x] **T1. Agregar unicidad de color por producto y validación pura de colores/stock con pruebas.** RF-02, RF-04, RF-07, RF-09, RNF-01
  - Hecho cuando: `prisma/schema.prisma` y su migración definen `@@unique([productId, name])` en `Color`; `lib/admin/color-validation.ts` normaliza nombres y valida colores (nombre obligatorio, stock entero ≥ 0, sin duplicados en el producto, y exige ≥1 color si el producto es/queda activo); `tests/admin-color-validation.test.mjs` pasa con `node --test`.

- [x] **T2. Crear script idempotente de backfill de color "Único" para productos sin colores.** RF-03
  - Hecho cuando: `scripts/backfill-unique-colors.mjs` asigna un color `Único` con stock `0` solo a productos existentes sin colores y puede re-ejecutarse sin duplicar datos; el comando de ejecución queda documentado (p. ej. en `package.json` y/o `README.md`) para entornos existentes.

- [x] **T3. Implementar operaciones atómicas de stock con prueba de no-negativo y concurrencia.** RF-11, RF-16, RNF-03
  - Hecho cuando: `lib/stock.ts` expone operaciones atómicas para descontar y reponer stock por color (descuento condicional que nunca deja `stock < 0`, reposición sin requerir producto activo) reutilizables; `tests/stock-operations.test.mjs` pasa verificando descuento/reposición correctos y que dos descuentos concurrentes sobre el mismo color con stock limitado no dejan el stock en negativo ni descuentan más del disponible.

- [x] **T4. Implementar persistencia y acciones admin de colores/visibilidad con prueba de color en pedidos.** RF-01, RF-02, RF-04, RF-05, RF-07, RF-14, RF-17, RF-18, RNF-01
  - Hecho cuando: `lib/admin/products.ts` y `app/admin/(panel)/products/actions.ts` (con sesión de administrador verificada en servidor) permiten crear/editar productos con colores y estado visible, sincronizan colores en transacción (crear/actualizar/eliminar solo los permitidos), exigen ≥1 color si activo, rechazan nombres duplicados y rechazan quitar un color asociado a pedidos con mensaje claro (solo permite stock en 0), y permiten desactivar/reactivar; `tests/admin-color-removal.test.mjs` pasa.

- [x] **T5. Actualizar formulario admin de crear/editar producto con colores y visibilidad.** RF-01, RF-02, RF-05, RF-09, RF-17, RNF-02
  - Hecho cuando: `ProductForm` y las páginas de crear/editar permiten gestionar colores (agregar, editar nombre y stock entero ≥ 0, quitar) y la casilla "Visible en la tienda", muestran errores claros de validación/negocio, conservan los datos e imagen existentes cuando corresponde y son utilizables desde 360 px y en escritorio.

- [x] **T6. Actualizar lista admin con stock, cambio de stock y acciones "Quitar de la tienda"/"Activar".** RF-08, RF-09, RF-10, RF-12, RF-13, RF-14, RF-17, RF-18, RNF-02
  - Hecho cuando: la lista muestra stock total y stock por color y el estado del producto; permite cambiar el stock de un color (solo enteros ≥ 0) reflejando el cambio en la tienda sin espera; un producto activo ofrece "Quitar de la tienda" con diálogo de confirmación (título `¿Quitar [nombre del producto] de la tienda?`, texto `Dejará de verse en el catálogo. Los pedidos anteriores no cambian. Puedes volver a activarlo cuando quieras.`, `Cancelar` con foco por defecto y confirmación destructiva `Quitar de la tienda`) que lo marca inactivo; un producto inactivo se muestra "Inactivo" y ofrece "Activar" sin confirmación; las acciones se verifican en servidor y la UI es usable desde 360 px.

- [x] **T7. Reflejar estados de stock/visibilidad en tienda con prueba de catálogo.** RF-06, RF-10, RF-12, RF-15, RF-19, RNF-02
  - Hecho cuando: el detalle muestra los colores reales del producto con su disponibilidad; catálogo y detalle presentan "Agotado" cuando todos los colores de un producto activo tienen stock 0; los productos inactivos no aparecen en catálogo/búsqueda y su detalle responde "no encontrado"; `tests/catalog-inactive-product.test.mjs` pasa.

- [x] **T8. Documentar, verificar y cerrar la implementación del Tema 1.** Criterios de finalización, DoD, RNF-01, RNF-02, RNF-03
  - Hecho cuando: `npm.cmd run lint`, `npm.cmd run build` y `npm.cmd test` pasan; migración, script de backfill y documentación afectada (`README.md`, docs) están actualizados; `spec.md`, `plan.md`, `tasks.md` y `MEMORY.md` reflejan el estado real. Verificación manual en entorno de pruebas (gestión de colores/validaciones, stock y reflejo en tienda, diálogo "Quitar de la tienda"/"Activar", producto inactivo no visible, 360 px/escritorio) pendiente de confirmación por el usuario.
