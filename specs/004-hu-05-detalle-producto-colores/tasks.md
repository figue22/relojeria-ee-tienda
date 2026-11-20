# Tareas 004 — HU-05: Detalle de producto con colores

Estado: completada

Spec: `specs/004-hu-05-detalle-producto-colores/spec.md` (aprobada) · Plan: `specs/004-hu-05-detalle-producto-colores/plan.md` (aprobado)

- [x] **T1. Implementar reglas puras de detalle y garantía con pruebas.** RF-01, RF-02, RF-03, RF-04, RF-06
  - Hecho cuando: `lib/product-detail.ts` define `PRODUCT_WARRANTY_TEXT` con el texto literal de garantía (P11) y las funciones puras `isColorAvailable`, `getDefaultSelectedColorId`, `isAllOutOfStock` y `resolvePublicProductVisibility`; `tests/product-detail.test.mjs` pasa con `node --test` cubriendo selección por defecto del primer color con stock, estados disponible/agotado y todos agotados, y visibilidad pública de producto nulo, inactivo y activo.

- [x] **T2. Implementar consulta pública de detalle de producto.** RF-01, RF-02, RF-06
  - Hecho cuando: `lib/products.ts` expone una función tipada que retorna el detalle de un producto solo si `active=true`, incluyendo marca y todos sus colores en orden determinista (`createdAt asc, id asc`), o `null` si no existe o no está activo.

- [x] **T3. Crear componentes de detalle y selector de colores.** RF-01, RF-02, RF-03, RF-04, RF-05, RF-07, RNF-01
  - Hecho cuando: `components/product/ColorSelector.tsx` (cliente) muestra todos los colores indicando disponible o agotado, selecciona por defecto el primero con stock, deshabilita los agotados para selección y refleja el color seleccionado; `components/product/ProductDetail.tsx` muestra imagen optimizada, marca, nombre, precio formateado en COP, descripción, garantía literal, estado "Agotado" cuando ningún color tiene stock y el botón "Agregar al carrito" visible pero deshabilitado.

- [x] **T4. Crear página de detalle, estado no encontrado y navegación desde catálogo.** RF-01, RF-06, RF-07
  - Hecho cuando: `app/products/[id]/page.tsx` obtiene el detalle público y lo renderiza, `app/products/[id]/not-found.tsx` muestra un mensaje claro de "no encontrado" y la página invoca `notFound()` si el producto no existe o no está activo; `components/catalog/ProductCard.tsx` enlaza cada tarjeta al detalle `/products/[id]`.

- [x] **T5. Aplicar estilos responsive del detalle y selector.** RF-07, RNF-01, RNF-02
  - Hecho cuando: `app/globals.css` presenta la página de detalle y el selector sin desbordes y de forma usable desde 360 px y en escritorio, con estados visuales claros para colores disponibles, agotados y deshabilitados e imágenes mostradas de forma optimizada.

- [x] **T6. Verificar y cerrar la implementación.** Criterios de finalización, DoD, RNF-01, RNF-02
  - Hecho cuando: `npm.cmd run lint`, `npm.cmd run build` y `npm.cmd test` pasan (37/37); `README.md`, `MEMORY.md` y docs afectadas actualizadas. Verificación manual en entorno de pruebas pendiente por el usuario: navegación desde catálogo, contenido completo con garantía literal, selector/selección por defecto/agotados, producto "Agotado" cuando corresponde, botón "Agregar al carrito" deshabilitado, página "no encontrado" para inexistente/inactivo y correcta visualización en 360 px y escritorio.

