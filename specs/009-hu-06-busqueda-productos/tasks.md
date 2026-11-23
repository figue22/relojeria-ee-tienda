# Tareas 009 - HU-06: Búsqueda y filtros del catálogo

Estado: borrador
Spec: `specs/009-hu-06-busqueda-productos/spec.md`
Plan: `specs/009-hu-06-busqueda-productos/plan.md`

- [x] **T1. Helpers puros de filtros y pruebas.** RF-02, RF-05, RF-06, RF-07, RF-08
  - Hecho cuando: `lib/catalog.ts` exporta `CatalogFilters`, `CatalogFiltersInput`, `normalizeSearchQuery`, `normalizeCatalogFilters` y `hasCatalogFilters`; `tests/catalog.test.mjs` cubre normalización, vacío/espacios, valores inválidos y detección de filtros activos; `npm.cmd test` pasa.

- [x] **T2. Consulta de catálogo y opciones de filtro en BD.** RF-02, RF-03, RF-04, RF-05, RF-06, RF-09, RF-10, RF-11
  - Hecho cuando: `lib/products.ts` expone `getCatalogFilterOptions()` (marcas con productos activos y nombres de color distintos ordenados alfabéticamente) y `getActiveProductsPage` acepta `filters` aplicando búsqueda parcial case-insensitive por nombre de producto o marca, filtro por `brandId`, filtro por nombre de color (match si el producto tiene cualquiera de sus colores) y solo productos activos.

- [x] **T3. Action de catálogo con filtros.** RF-06, RF-09
  - Hecho cuando: `app/actions/catalog.ts` acepta `filters` en `loadMoreProducts` y retorna la siguiente página usando los mismos criterios, sin cambiar el contrato existente para llamadas sin filtros.

- [x] **T4. UI de búsqueda/filtros y paginación.** RF-01, RF-05, RF-06, RF-07, RF-08, RF-10, RNF-01
  - Hecho cuando: existe `components/catalog/CatalogBrowser.tsx` con controles de búsqueda texto, marca y color, aplicar/limpiar criterios, reinicio de listado al cambiar filtros, “Ver más” cargando solo resultados del criterio vigente sin duplicados, mensaje claro de sin resultados conservando controles, y formato de tarjeta existente.

- [x] **T5. Integración en página de catálogo.** RF-01, RF-07, RF-10, RF-11, RNF-03
  - Hecho cuando: `app/(store)/page.tsx` carga opciones de filtro y primera página, renderiza `CatalogBrowser`; el catálogo sin criterios sigue funcionando; `CatalogLoadMore` se elimina o deja sin uso muerto; no se rompen flujos de detalle/carrito.

- [x] **T6. Estilos responsive de controles.** RNF-01
  - Hecho cuando: controles de búsqueda/filtros son usables desde 360 px y escritorio, sin desbordes ni pérdida de acceso; estilos siguen el patrón visual existente en `app/globals.css`.

- [x] **T7. Documentación y verificación.** Criterios de finalización, DoD
  - Hecho cuando: `README.md`, `MEMORY.md` y `specs/009-hu-06-busqueda-productos/{spec,plan,tasks}.md` reflejan estado real; `npm.cmd run lint`, `npm.cmd run build`, `npm.cmd test` pasan; verificación manual cubre búsqueda por nombre/marca, filtros marca/color individual y combinados, limpiar, sin resultados, “Ver más” con filtros y 360 px/escritorio.