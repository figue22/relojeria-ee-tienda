# Tareas 012 - HU-11: Gestionar marcas

Estado: en progreso
Spec: `specs/012-hu-11-marcas/spec.md`
Plan: `specs/012-hu-11-marcas/plan.md`

- [x] **T1. Dominio y validación de marcas.** RF-02,03,04,05,06,RNF-02
  - Hecho cuando: existe `lib/admin/brands.ts` con normalización, clave de unicidad sin mayúsculas/tildes, validación 1-40, listado con conteo de productos y reglas de eliminar/renombrar; pruebas unitarias cubren duplicados `Marca`/`Márca`, espacios y auto-renombre.

- [x] **T2. Acciones admin protegidas.** RF-01,03,04,05,06,07,RNF-01,RNF-02,RNF-03
  - Hecho cuando: `app/admin/(panel)/brands/actions.ts` usa `requireAdmin()`, crea/renombra/elimina con validación servidor, devuelve mensaje exacto al eliminar marca con productos, pide confirmación en UI para eliminar marca sin productos y revalida rutas necesarias.

- [x] **T3. UI admin de marcas.** RF-02,03,04,06,07,RNF-03,RNF-04
  - Hecho cuando: `/admin/brands` muestra lista con nombre y cantidad de productos, estado vacío, crear/renombrar/eliminar; funciona en móvil/escritorio con estilos admin existentes; nav admin incluye “Marcas”.

- [x] **T4. Integración catálogo/filtros/formularios.** RF-08,09
  - Hecho cuando: renombrar marca se refleja en catálogo, filtro público y formularios de producto sin recarga manual tras la acción; filtro público sigue mostrando solo marcas con productos activos en orden alfabético.

- [x] **T5. Pruebas de integración y acceso.** RF-01,05,06,08,RNF-01,RNF-05
  - Hecho cuando: pruebas cubren acceso/acción sin sesión rechazada, duplicado con tilde/mayúscula rechazado, eliminación bloqueada con productos activos/inactivos, y eliminación permitida sin productos; suite relevante pasa.

- [x] **T6. Docs y verificación final.** DoD
  - Hecho cuando: README/MEMORY/spec/plan/tasks actualizados; `npm.cmd run lint`, `npm.cmd run build`, `npm.cmd test` en verde; verificación manual móvil/escritorio registrada por el usuario.
