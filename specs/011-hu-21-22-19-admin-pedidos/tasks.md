# Tareas 011 - HU-21, HU-22 y HU-19: Gestión de pedidos en admin

Estado: aprobado
Spec: `specs/011-hu-21-22-19-admin-pedidos/spec.md`
Plan: `specs/011-hu-21-22-19-admin-pedidos/plan.md`

- [x] **T1. Dominio admin de pedidos y helpers.** RF-01,03,04,05,06,11,16,18, RNF-01,02,05
  - Hecho cuando: `lib/admin/orders.ts` expone listado paginado (20), filtros por estado con conteos, búsqueda por id/nombre/teléfono, detalle con ítems/precios históricos/fechas estado, cálculo tiempo restante/vencido y validación de transiciones. Sin PII en logs.

- [x] **T2. Lista admin de pedidos (HU-21).** RF-01-08, RNF-04
  - Hecho cuando: `/admin/orders` requiere sesión admin en servidor; muestra columnas/campos requeridos; pendientes con “Vence en…” o “Vencido” resaltado; orden desc, paginación 20; filtros con conteos; búsqueda; vacío claro; móvil tarjetas/escritorio tabla; menú admin incluye “Pedidos” con contador pendientes.

- [x] **T3. Detalle y acciones de estado (HU-22).** RF-09-16, RNF-01,02,03,04
  - Hecho cuando: `/admin/orders/[id]` muestra datos requeridos, WhatsApp al cliente, fechas por estado; avance solo en orden válido; cancelar solo pendiente con confirmación y reposición atómica de stock por color (incl. producto inactivo); cancelado/entregado no modificables; SHIPPED solo puede avanzar a DELIVERED; SHIPPED no pide guía; concurrencia/doble cambio muestra aviso sin aplicar.

- [x] **T4. Marcar como pagado (HU-19).** RF-17-23, RNF-01,02,03
  - Hecho cuando: botón solo en pendiente abre diálogo con monto/pedido; si envío por confirmar exige costo, recalcula total y persiste `shippingCostConfirmed=true`; vencido no cancelado permite pagar con advertencia; guarda `paidAt` y `paidByAdminId`; doble clic no repite; cancelado rechazado; no se manejan datos tarjetas/cuenta.

- [x] **T5. Pruebas automatizadas.** RNF-01,02,05, DoD
  - Hecho cuando: tests cubren tiempo restante/filtros/acceso sin sesión; transiciones válidas/inválidas; reposición stock al cancelar (incl. inactivo); cambio simultáneo/doble clic sin doble efecto; envío por confirmar recalcula total; pedido cancelado no se puede pagar.

- [x] **T6. Docs y verificación.** DoD
  - Hecho cuando: README/MEMORY/spec/plan/tasks actualizados según cambios reales; `npm.cmd run lint`, `npm.cmd run build`, `npm.cmd test` en verde; verificación manual móvil/escritorio registrada por el usuario (incluye retest `SHIPPED -> DELIVERED`).