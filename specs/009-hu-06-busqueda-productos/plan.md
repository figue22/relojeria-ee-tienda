# Plan 009 - HU-06: Búsqueda y filtros del catálogo

Estado: implementado y verificado manualmente
Spec: `specs/009-hu-06-busqueda-productos/spec.md`

## 1. Archivos y responsabilidades

| Archivo | Responsabilidad | RF |
|---|---|---|
| `lib/catalog.ts` | Tipos y helpers puros para filtros/paginación: normalizar texto de búsqueda, normalizar filtros, detectar filtros activos, fusionar páginas sin duplicados. | RF-02, RF-05, RF-06, RF-07 |
| `lib/products.ts` | Consultas Prisma: página de catálogo con filtros aplicados solo a productos activos; opciones de filtro (marcas y nombres de color distintos) desde datos activos. | RF-02, RF-03, RF-04, RF-05, RF-06, RF-09, RF-10, RF-11 |
| `app/actions/catalog.ts` | Server action para cargar más productos respetando filtros vigentes. | RF-06, RF-09 |
| `app/(store)/page.tsx` | Carga inicial: opciones de filtro + primera página del catálogo (sin criterios). | RF-01, RF-07, RF-10, RF-11 |
| `components/catalog/CatalogBrowser.tsx` | Componente cliente: controles de búsqueda/marca/color, estado de criterios, reinicio de paginación al cambiar filtros, carga “Ver más”, mensajes de vacío/sin resultados. | RF-01, RF-05, RF-06, RF-07, RF-08, RF-10, RNF-01 |
| `components/catalog/CatalogLoadMore.tsx` | Se reemplaza o simplifica; la lógica de paginación se integra en `CatalogBrowser` para evitar duplicar estado de filtros. | RF-06 |
| `components/catalog/EmptyCatalog.tsx` | Reutilizar/ajustar mensaje para distinguir catálogo vacío global vs. sin resultados por criterios. | RF-08, RF-12 existente |
| `app/globals.css` | Estilos de controles de búsqueda/filtros, responsivos desde 360 px. | RNF-01 |
| `tests/catalog.test.mjs` | Pruebas `node --test` de normalización de filtros, detección de filtros activos y comportamiento de paginación/fusión esperado por helpers puros. | RF-02, RF-05, RF-06, RF-07 |
| `README.md` | Documentar búsqueda/filtros en alcance del catálogo. | Criterio finalización |
| `MEMORY.md` | Registrar estado de spec 009. | SDD |

## 2. Funciones puras (sin acceso a BD)

En `lib/catalog.ts`:

- `normalizeSearchQuery(value: unknown): string`
  - Recorta espacios; colapsa espacios internos opcional; retorna `""` si vacío/solo espacios.
  - Cobertura: RF-02, RF-07.

- `normalizeCatalogFilters(input): CatalogFilters`
  - Entrada: `{ q?, brandId?, color? }` (valores desconocidos/blank se ignoran).
  - Salida: `{ q: string; brandId: string; color: string }` con strings normalizados (`""` = sin criterio).
  - Cobertura: RF-02, RF-05, RF-07.

- `hasCatalogFilters(filters: CatalogFilters): boolean`
  - True si algún criterio está activo.
  - Cobertura: RF-07, RF-08.

- `mergeUniqueById` existente se mantiene para RF-06/RF-11 de paginación.

No hay lógica dependiente de “hoy”; no se requiere parámetro de fecha.

## 3. Algoritmo (pseudocódigo)

### 3.1 Normalización de filtros
```text
normalizeSearchQuery(value):
  if value not string: return ""
  q = value.trim()
  if q == "": return ""
  return q

normalizeCatalogFilters(input):
  return {
    q: normalizeSearchQuery(input.q),
    brandId: typeof input.brandId == "string" ? input.brandId.trim() : "",
    color: typeof input.color == "string" ? input.color.trim() : ""
  }
```

### 3.2 Opciones de filtro (servidor, Prisma)
```text
getCatalogFilterOptions():
  brands = findMany brand where products.some(active=true), select id,name, orderBy name asc
  colorRows = findMany color where product.active=true, select name, distinct [name]
  colors = colorRows.map(name trimmed).filter(non-empty).unique case-insensitive preserve first
  colors.sort(localeCompare es, sensitivity base)
  return { brands, colors }
```
Cobertura: RF-11.

### 3.3 Consulta de página con filtros (servidor, Prisma)
```text
getActiveProductsPage({skip,take,filters}):
  {skip,take} = normalizePagination(...)
  f = normalizeCatalogFilters(filters)
  where = { active: true }
  if f.q:
    where.AND = [...(where.AND||[]), { OR: [
      { name: { contains: f.q, mode: "insensitive" } },
      { brand: { name: { contains: f.q, mode: "insensitive" } } }
    ]}]
  if f.brandId:
    where.brandId = f.brandId
  if f.color:
    where.colors = { some: { name: f.color } }
  rows = prisma.product.findMany({ where, orderBy [createdAt desc,id desc], skip, take:take+1, select ... })
  hasMore = rows.length > take
  items = map rows slice
  return { items, hasMore, nextSkip: skip + items.length }
```
Cobertura: RF-02, RF-03, RF-04, RF-05, RF-06, RF-09, RF-10.

### 3.4 UI cliente (`CatalogBrowser`)
```text
state: filters, draftQuery, products, hasMore, nextSkip, error, isPending
initial: from server (initialProducts/hasMore/nextSkip, filterOptions)

applyFilters(nextFilters):
  normalized = normalizeCatalogFilters(nextFilters)
  setError(null)
  startTransition(async () => {
    page = loadMoreProducts({ skip:0, take, filters: normalized })
    setFilters(normalized); setProducts(page.items); setHasMore(page.hasMore); setNextSkip(page.nextSkip)
  })

onSubmitSearch: applyFilters({ ...filters, q: draftQuery })
onBrandChange: applyFilters({ ...filters, brandId })
onColorChange: applyFilters({ ...filters, color })
onClear: setDraftQuery(""); applyFilters({ q:"", brandId:"", color:"" })
onLoadMore: loadMoreProducts({ skip: nextSkip, filters }) then mergeUniqueById

render:
  controls (search input+submit, brand select, color select, clear when hasCatalogFilters)
  if products empty:
    if hasCatalogFilters -> "No se encontraron productos..." + keep controls
    else -> EmptyCatalog global
  else grid + count + error + Ver más
```
Cobertura: RF-01, RF-05, RF-06, RF-07, RF-08, RNF-01.

## 4. Interfaz / contratos

```ts
// lib/catalog.ts
export type CatalogFilters = { q: string; brandId: string; color: string };
export type CatalogFiltersInput = Partial<Record<keyof CatalogFilters, unknown>>;
export function normalizeSearchQuery(value: unknown): string;
export function normalizeCatalogFilters(input?: CatalogFiltersInput): CatalogFilters;
export function hasCatalogFilters(filters: CatalogFilters): boolean;

// lib/products.ts
export type CatalogFilterOptions = {
  brands: Array<{ id: string; name: string }>;
  colors: string[];
};
export async function getCatalogFilterOptions(): Promise<CatalogFilterOptions>;
export async function getActiveProductsPage(params?: {
  skip?: number; take?: number; filters?: CatalogFiltersInput;
}): Promise<CatalogPage>;

// app/actions/catalog.ts
export async function loadMoreProducts(params: {
  skip: number; take?: number; filters?: CatalogFiltersInput;
}): Promise<CatalogPage>;
```

## 5. Decisiones y alternativas

- **Filtrado en servidor con Prisma** (elegida): garantiza RF-09/RNF-02 y funciona con paginación. *Alternativa descartada:* filtrar en cliente sobre productos cargados; descartada porque no ve productos no cargados y rompe “Ver más” con criterios.
- **Estado de filtros en cliente (`CatalogBrowser`)** (elegida): simple, no requiere cambiar rutas; reinicia paginación al aplicar. *Alternativa descartada:* sincronizar filtros en URL query params; útil pero añade complejidad y no está pedido por HU-06/MVP.
- **Búsqueda por `contains` insensitive en nombre producto y marca** (elegida): cumple decisión confirmada y Postgres/Prisma lo soporta. *Alternativa descartada:* búsqueda full-text/índice; excesiva para ~170 productos.
- **Filtro de color por nombre exacto seleccionado desde opciones** (elegida): evita ambigüedad de entrada libre; opciones vienen de BD activa (RF-11). *Alternativa descartada:* texto libre de color; puede dar resultados confusos.
- **Opciones de filtros desde productos activos** (elegida): evita mostrar marcas/colores sin resultados relevantes por inactividad. *Alternativa descartada:* listar todas las marcas/colores aunque no tengan productos activos.

## 6. Estrategia de tests (`node --test`)

Extender `tests/catalog.test.mjs` (helpers puros, sin BD):
- `normalizeSearchQuery` recorta y trata vacío/espacios/no-string. (RF-02, RF-07)
- `normalizeCatalogFilters` normaliza campos, ignora valores inválidos. (RF-05, RF-07)
- `hasCatalogFilters` detecta ausencia/presencia de criterios. (RF-07, RF-08)
- Mantener pruebas existentes de `normalizePagination`, `getPageRange`, `mergeUniqueById`. (RF-06)

No se agregan pruebas de integración Prisma en `node --test` por el patrón actual del repo (hay tests DB solo donde ya existen y con DB disponible); la consulta se valida por revisión y verificación manual/e2e del flujo. Si se desea, puede añadirse test de integración opcional siguiendo el patrón de `tests/order-creation.test.mjs`, pero no es requerido para la lógica pura.

Verificación final: `npm.cmd run lint`, `npm.cmd run build`, `npm.cmd test`.

## 7. Riesgos / notas

- `mode: "insensitive"` requiere Prisma con Postgres; el proyecto ya usa Postgres.
- Nombres de color con mayúsculas/minúsculas distintas en BD se normalizan en opciones por comparación case-insensitive para no duplicar; el filtro enviará el valor canónico mostrado.
- El componente `CatalogLoadMore` actual será reemplazado por `CatalogBrowser`; revisar imports.
- Mantener `EmptyCatalog` para el caso sin productos activos globales; sin resultados por filtros usa mensaje específico dentro del browser.