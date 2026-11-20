# Plan 004 — HU-05: Detalle de producto con colores

Estado: implementado

Spec: `specs/004-hu-05-detalle-producto-colores/spec.md` (aprobada). Cubre HU-05 (RF-01 a RF-07, RNF-01, RNF-02). **Dependencia:** Spec 001 (catálogo público y datos de productos/colores en BD).

## 1. Archivos y responsabilidades

| Archivo/ruta | Responsabilidad | RF/RNF |
|---|---|---|
| `lib/product-detail.ts` | Constante `PRODUCT_WARRANTY_TEXT` (texto literal P11) y funciones puras de reglas de disponibilidad/selección de colores y visibilidad pública del producto | RF-01, RF-02, RF-03, RF-04, RF-06 |
| `lib/products.ts` | Consulta de detalle público por id: retorna producto solo si `active=true`, con marca y todos sus colores en orden determinista (`createdAt asc, id asc`); `null` si no existe o no está activo | RF-01, RF-02, RF-06 |
| `app/products/[id]/page.tsx` | Página de detalle (server): obtiene datos, aplica `notFound()` si no disponible, renderiza imagen/marca/nombre/precio COP/descripción/garantía, selector de colores y botón deshabilitado | RF-01, RF-02, RF-03, RF-04, RF-05, RF-06, RF-07, RNF-01 |
| `app/products/[id]/not-found.tsx` | Página de "no encontrado" para producto inexistente o inactivo | RF-06 |
| `components/product/ColorSelector.tsx` | Componente cliente: muestra todos los colores con estado disponible/agotado, selecciona por defecto el primero con stock, deshabilita selección de agotados y expone el color seleccionado (solo UI; sin carrito) | RF-02, RF-03, RF-05 |
| `components/product/ProductDetail.tsx` | Composición de la vista de detalle (imagen optimizada, información, garantía, selector, estado "Agotado" y botón "Agregar al carrito" visible pero deshabilitado) | RF-01, RF-02, RF-03, RF-04, RF-05, RF-07, RNF-01 |
| `components/catalog/ProductCard.tsx` | Envolver tarjeta en enlace al detalle (`/products/[id]`) para cumplir navegación desde catálogo | RF-01 |
| `app/globals.css` | Estilos responsive (≥360 px) de la página de detalle, selector de colores y estados (disponible/agotado/deshabilitado), sin desbordes | RF-07, RNF-02 |
| `tests/product-detail.test.mjs` | Pruebas automáticas de reglas puras: producto con colores (selección por defecto y disponibilidad/agotado) y producto inactivo/no disponible según criterio definido | RF-02, RF-03, RF-04, RF-06, criterios |
| `README.md` / `MEMORY.md` | Actualizar estado/alcance de HU-05 al implementar y verificar (DoD) | DoD |

> No se crean migraciones ni se modifica el esquema (soportado por Spec 001). No se implementa lógica de carrito/compra (HU-13+).

## 2. Funciones puras (con `hoy`/`now` como parámetro)

- No hay reglas dependientes de fecha/hora en HU-05, por lo que no se requieren funciones con `hoy/now`.
- Funciones puras previstas (sin BD, sin red, sin efectos secundarios), en `lib/product-detail.ts`:
  - `PRODUCT_WARRANTY_TEXT: string` — texto literal de garantía (P11). [RF-01]
  - `isColorAvailable(color: { stock: number }): boolean` — `stock > 0`. [RF-02, RF-03]
  - `getDefaultSelectedColorId(colors: Array<{ id: string; stock: number }>): string | null` — id del primer color con stock en el orden recibido; `null` si ninguno tiene stock. [RF-02, RF-04]
  - `isAllOutOfStock(colors: Array<{ stock: number }>): boolean` — `true` cuando no hay colores con stock > 0 (incluye lista vacía tratada como no disponible para compra/selección). [RF-04]
  - `resolvePublicProductVisibility(product: { active: boolean } | null | undefined): "available" | "not_found"` — criterio de disponibilidad pública: no encontrado si es nulo o `active=false`. [RF-06]

## 3. Algoritmo (pseudocódigo)

### Navegación desde catálogo (RF-01)
1. Renderizar cada tarjeta de producto como enlace a `/products/{id}`.
2. Al seleccionar, navegar a la página de detalle del producto.

### Carga y visibilidad del detalle (RF-01, RF-06, RF-07)
1. Recibir `id` de la ruta.
2. Consultar `getActiveProductDetailById(id)`: buscar producto por id con `brand` y `colors` ordenados (`createdAt asc, id asc`); si no existe o `active=false`, retornar `null`.
3. Si `null` → invocar `notFound()` (página "no encontrado"). [RF-06]
4. Renderizar detalle con imagen (`next/image`, tamaños responsivos), marca, nombre, precio `formatCOP`, descripción y `PRODUCT_WARRANTY_TEXT`. [RF-01, RF-07, RNF-01]

### Selección y disponibilidad de colores (RF-02, RF-03, RF-04)
1. Recibir lista completa de colores del producto (orden determinista).
2. Calcular `selectedId = getDefaultSelectedColorId(colors)` y `allOut = isAllOutOfStock(colors)`.
3. Inicializar selector con `selectedId` (si `null`, sin selección válida).
4. Para cada color mostrar nombre y estado: "Disponible" si `stock > 0`, "Agotado" si `stock === 0`.
5. Renderizar colores agotados como opciones deshabilitadas/no seleccionables. [RF-03]
6. Si `allOut` mostrar indicador "Agotado" del producto. [RF-04]

### Acción de carrito no disponible (RF-05)
1. Renderizar botón con etiqueta "Agregar al carrito" siempre visible y `disabled` (sin acción), independiente del color seleccionado, mientras HU-13 no esté implementada.

## 4. Interfaz

- **Ruta pública:** `/products/[id]` — página de detalle del producto activo.
- **Contenido (RF-01):** imagen del producto (optimizada), marca, nombre, precio formateado en COP, descripción, sección de garantía con el texto literal P11.
- **Selector de colores (RF-02, RF-03):** lista/controles de todos los colores; cada uno indica disponible o agotado; agotados deshabilitados; por defecto seleccionado el primero con stock.
- **Estado de producto agotado (RF-04):** mensaje visible "Agotado" cuando ningún color tiene stock.
- **Carrito (RF-05):** botón "Agregar al carrito" visible pero deshabilitado.
- **No encontrado (RF-06):** `not-found` con mensaje claro en español para producto inexistente o inactivo.
- **Responsive (RF-07, RNF-01):** diseño usable sin desbordes desde 360 px hasta escritorio; imagen servida con `next/image` y `sizes` adecuados.

## 5. Decisiones justificadas (y alternativa descartada)

| Decisión | Justificación | Alternativa descartada |
|---|---|---|
| **Ruta pública `/products/[id]`** con `not-found.tsx` de App Router | Convención técnica clara y soporte nativo de `notFound()` para RF-06; separa tienda pública de `/admin/products` | Ruta localizada `/producto/[id]` (válida, pero menos consistente con rutas técnicas existentes) o página genérica de error sin `not-found` dedicado |
| **Lógica de colores/visibilidad en funciones puras (`lib/product-detail.ts`)** | Permite pruebas automáticas deterministas sin BD (criterios de finalización) y mantiene reglas fuera de UI (constitución 3) | Calcular selección/disponibilidad inline en componentes (difícil de probar y propenso a duplicación) |
| **Consulta de detalle en `lib/products.ts` filtrando `active=true`** | Reutiliza módulo de acceso a productos, evita exponer inactivos y centraliza acceso a datos | Consultar Prisma directamente en la página (acopla UI a BD) o filtrar solo en cliente (expone datos/inseguro) |
| **`ColorSelector` como componente cliente; página server-side** | La selección de color es interacción de UI sin persistencia; datos se obtienen en servidor y se benefician de renderizado/`next/image` optimizado | Hacer toda la página cliente (más JS innecesario) o no permitir cambio visual de selección |
| **Garantía como constante `PRODUCT_WARRANTY_TEXT`** | Texto literal verificable, única fuente y fácil de referenciar en UI/pruebas | Hardcodear en JSX en múltiples sitios (riesgo de inconsistencia) |
| **Orden determinista de colores `createdAt asc, id asc`** | Define sin ambigüedad "el primer color con stock" (RF-02) y resultados estables | Sin orden explícito (resultado no determinista) |

## 6. Estrategia de tests con `node --test`

| Prueba | Archivo | Cubre |
|---|---|---|
| Producto con colores: retorna primer color con stock como selección por defecto, marca disponibles/agotados y detecta "todos agotados" cuando corresponde | `tests/product-detail.test.mjs` | RF-02, RF-03, RF-04 |
| Producto inactivo/no disponible: criterio de visibilidad pública devuelve "no encontrado" para `null` o `active=false` (y disponible para activo) | `tests/product-detail.test.mjs` | RF-06, criterio de finalización |

- **Ejecución:** `npm.cmd test` (`node --experimental-strip-types --test`).
- **Alcance:** pruebas puras sin BD/red sobre `lib/product-detail.ts` (y helpers puros relacionados si aplica).
- **Verificación manual (DoD):** navegación desde tarjeta de catálogo, contenido completo del detalle y garantía literal, selector/estados, botón "Agregar al carrito" deshabilitado, página "no encontrado", imágenes optimizadas, responsive 360 px/escritorio, y `npm.cmd run lint`, `npm.cmd run build`, `npm.cmd test` en verde.

## 7. Trazabilidad HU → RF
- HU-05: RF-01, RF-02, RF-03, RF-04, RF-05, RF-06, RF-07
- Transversales: RNF-01 (imágenes optimizadas), RNF-02 (alcance HU-05, 360 px/escritorio)
