# Plan 006 — HU-13 y HU-14: Carrito de compras

Estado: implementado y verificado (automática y manual en verde)

Spec: `specs/006-hu-13-14-carrito/spec.md` (aprobada). Cubre HU-13 (RF-01–RF-08) y HU-14 (RF-09–RF-16), RNF-01–RNF-04. **Dependencias:** Spec 001, 004 y 005 implementadas.

## 1. Archivos y responsabilidades

| Archivo/ruta | Responsabilidad | RF/RNF |
|---|---|---|
| `lib/cart.ts` | Tipos y lógica pura del carrito (sin BD ni React): ítem almacenado `{ colorId, quantity }`, orden de incorporación; agregar/sumar cantidad del mismo color o crear línea nueva; limitar al tope por stock con resultado informable; actualizar cantidad (1..stock) y quitar línea; conteo total de unidades (contador encabezado); subtotal de línea y total (suma de subtotales). | RF-03, RF-04, RF-05, RF-06, RF-07, RF-12, RF-13, RF-14, RNF-03, RNF-04 |
| `app/actions/cart.ts` | Server action `getCartVariants(colorIds)` (`"use server"`): consulta en una sola operación la información y disponibilidad/stock actual de las variantes solicitadas (producto activo, datos de presentación, color, stock). Fuente autoritativa en BD; no expone mutaciones ni reserva stock. | RF-09, RF-11, RNF-02, RNF-04 |
| `components/cart/CartProvider.tsx` | Proveedor cliente de estado en memoria (React Context): mantiene arreglo de ítems almacenados (solo `colorId` y `quantity`) y expone operaciones (agregar, actualizar cantidad, quitar, reemplazar/sincronizar tras revalidación) y conteo derivado. Sin persistencia entre recargas/cierres. | RF-06, RF-07, RF-08, RF-12, RF-13, RNF-04 |
| `app/layout.tsx` | Envuelve la shell con `CartProvider` para compartir estado/contador entre encabezado y páginas. | RF-06, RF-08 |
| `components/layout/Header.tsx` | Muestra indicador numérico de unidades junto al enlace «Carrito» (suma de cantidades) actualizado sin recargar; conserva navegación existente. | RF-06, RF-12, RF-13 |
| `components/product/ProductPurchaseControls.tsx` | Componente cliente en detalle: selector de color (reutiliza reglas de disponibilidad de `lib/product-detail.ts`), selector de cantidad 1..stock del color seleccionado, botón «Agregar al carrito» habilitado/deshabilitado según RF-02, acción de agregar usando lógica de `lib/cart.ts` + contexto (sin recarga), aviso de confirmación y mensaje claro cuando se limita al tope por stock. | RF-01, RF-02, RF-03, RF-04, RF-05, RF-06, RNF-01 |
| `components/product/ProductDetail.tsx` | Integra `ProductPurchaseControls` (reemplaza selector/botón deshabilitado de HU-05), pasando producto/colores necesarios; mantiene presentación de datos del producto. | RF-01, RF-02, RF-06 |
| `components/product/ColorSelector.tsx` | Se elimina o se deja de usar si su responsabilidad queda absorbida por `ProductPurchaseControls` (evitar duplicación); la selección de color/estado agotado se conserva en los controles de compra. | RF-02 |
| `app/carrito/page.tsx` | Ruta `/carrito`: renderiza la experiencia de carrito (cliente) que, al acceder, dispara revalidación de variantes vía `getCartVariants` y muestra contenido/estado vacío. | RF-09, RF-15 |
| `components/cart/CartPageContent.tsx` | Componente cliente de la página: al montar consulta variantes en una sola operación, reconcilia ítems almacenados con disponibilidad/estado actual (ajusta cantidad o quita línea con avisos claros), y renderiza listado (foto, marca, nombre, color, precio unitario COP, cantidad, subtotal, «Quitar»), controles «−»/«+», subtotal/total (sin envío) recalculados al instante, contador actualizado, estado vacío con botón «Ver catálogo» y botón «Continuar con el pedido» visible pero deshabilitado. | RF-09, RF-10, RF-11, RF-12, RF-13, RF-14, RF-15, RF-16, RNF-01, RNF-02, RNF-03 |
| `app/globals.css` | Estilos responsive (≥360 px y escritorio) para controles de cantidad/agregar en detalle, aviso de confirmación, badge/contador de carrito, página de carrito (lista, controles, avisos, estado vacío, totales). | RNF-01 |
| `tests/cart-logic.test.mjs` | Pruebas automáticas (`node --test`) de lógica pura: suma de cantidades para mismo producto+color, creación de línea distinta por otro color, límite de stock al agregar/actualizar, y cálculo de subtotal de línea/total. | RF-03, RF-04, RF-05, RF-12, RF-14 (lógica), Criterios de finalización |
| `README.md`, `MEMORY.md`, `specs/006-hu-13-14-carrito/{spec,plan,tasks}.md` | Actualización de estado, alcance implementado y notas (carrito en memoria, sin persistencia HU-15; contador; botón continuar deshabilitado). | DoD |

> Sin cambios de esquema Prisma. No se crea persistencia en BD/localStorage del carrito. Los datos de presentación/precio se resuelven siempre desde servidor (RNF-04).

## 2. Funciones puras (con `hoy` como parámetro)

- No hay reglas dependientes de fecha/hora en HU-13/HU-14, por lo que no se requieren funciones con `hoy/now`.
- Funciones puras previstas en `lib/cart.ts` (sin BD, sin red, sin efectos secundarios, sin React):
  - `countCartUnits(items): number` — suma de cantidades de todas las líneas (contador encabezado). [RF-06, RF-12, RF-13]
  - `addCartItem(items, { colorId, quantity, availableStock })` — si `colorId` existe suma cantidad, si no crea línea al final (orden de incorporación); resultado limitado a `availableStock`; devuelve `{ items, addedQuantity, limited }` (o equivalente) para mensaje claro cuando se alcanza el tope. [RF-03, RF-04, RF-05]
  - `updateCartItemQuantity(items, colorId, quantity, availableStock)` — ajusta cantidad a rango 1..`availableStock` y devuelve ítems actualizados. [RF-12]
  - `removeCartItem(items, colorId)` — elimina la línea. [RF-13]
  - `calculateLineSubtotal(unitPrice, quantity): number` — subtotal de línea. [RF-10, RF-14]
  - `calculateCartTotal(lines: Array<{ unitPrice: number; quantity: number }>): number` — total (sin envío) como suma de subtotales. [RF-14]
  - (Opcional, pura) `reconcileStoredItems(storedItems, variantStates)` — dado estado actual por variante (stock disponible o no disponible/inactiva), produce ítems almacenados ajustados/filtrados y avisos para reflejar en UI; facilita coherencia con RF-11. [RF-11]

## 3. Algoritmo (pseudocódigo)

### Agregar al carrito (HU-13, detalle)
1. UI conoce color seleccionado y su `stock` actual (datos del detalle) y cantidad elegida `q` (1..stock). Botón habilitado solo si variante disponible y `q` válido. [RF-01, RF-02]
2. Al pulsar «Agregar al carrito»: `result = addCartItem(storedItems, { colorId, quantity: q, availableStock: stock })`.
3. Si `result.limited` o no se pudo agregar todo lo solicitado por tope, mostrar mensaje claro de límite de stock; si se agregó/actualizó, guardar `result.items` en contexto, actualizar contador (derivado) y mostrar aviso de confirmación, sin recargar. [RF-03–RF-06]
4. Estado vive en memoria del proveedor (se pierde al recargar). Nunca persistir nombres/precios en el ítem. [RF-07, RF-08]

### Revalidar y mostrar carrito (HU-14, al abrir)
1. Leer `storedItems` del contexto; si vacío → estado vacío con «Ver catálogo». [RF-15]
2. Consultar en una sola llamada `getCartVariants(storedItems.map(i => i.colorId))`. [RF-09]
3. Para cada ítem (en orden de incorporación):
   - Si variante no existe, producto inactivo o stock == 0 → quitar línea y registrar aviso claro. [RF-11]
   - Si `stock < quantity` → ajustar `quantity = stock`, registrar aviso claro. [RF-11]
   - Si disponible → conservar cantidad (≤ stock) y asociar datos de presentación/precio del servidor. [RF-10, RNF-04]
4. Si hubo ajustes/quitados, sincronizar ítems almacenados en contexto y mostrar avisos; recalcular totales/contador. [RF-11, RF-14]
5. Renderizar líneas con datos del servidor, controles «−»/«+» (1..stock), «Quitar», subtotales y total COP, y «Continuar con el pedido» deshabilitado. [RF-10, RF-12, RF-13, RF-14, RF-16]

### Modificar cantidad / quitar (HU-14)
1. «−»/«+»: `updateCartItemQuantity` con `availableStock` conocido de la variante revalidada; actualizar contexto y recalcular al instante subtotal, total y contador. [RF-12, RF-14]
2. «Quitar»: `removeCartItem`; actualizar contexto y recalcular al instante. [RF-13, RF-14]

## 4. Interfaz

- **Detalle de producto (`/products/[id]`):** selector de color disponible, control de cantidad (1 hasta stock del color), botón «Agregar al carrito» (habilitado solo con variante disponible y cantidad válida; deshabilitado si color agotado) y aviso/mensaje de confirmación o de límite de stock, sin recarga. Usable ≥360 px. [RF-01, RF-02, RF-05, RF-06, RNF-01]
- **Encabezado:** enlace «Carrito» con contador numérico de unidades totales, actualizado al agregar/modificar/quitar sin recarga. [RF-06, RF-12, RF-13]
- **Página `/carrito`:** lista de líneas (foto, marca, nombre, color, precio unitario COP, cantidad con «−»/«+», subtotal, «Quitar»), avisos cuando se ajusta o quita por disponibilidad, subtotal y total (sin envío) en COP, botón «Continuar con el pedido» visible y deshabilitado. Estado vacío: mensaje y botón «Ver catálogo». Usable ≥360 px y escritorio. [RF-09–RF-16, RNF-01, RNF-03]

## 5. Decisiones justificadas (y alternativa descartada)

| Decisión | Justificación | Alternativa descartada |
|---|---|---|
| **Estado en memoria con React Context + lógica pura en `lib/cart.ts`** | Cumple RF-08/RNF-04 (sin persistencia) y permite probar suma/límites/totales con `node --test` sin UI/BD. | Lógica solo dentro de componentes (difícil de probar) o estado global externo innecesario para el alcance. |
| **Almacenar solo `{colorId, quantity}` y resolver presentación/precio desde servidor** | Exigido por RF-07/RNF-04/RNF-02; evita precios/nombres obsoletos o manipulados en cliente. | Guardar nombre/precio/foto en cliente (viola spec y puede desincronizarse). |
| **Revalidación en una sola operación al abrir carrito (`getCartVariants`)** | Cumple RF-09 y centraliza la fuente autoritativa de stock/estado antes de mostrar/ajustar. | Múltiples consultas por ítem o confiar en datos del momento de agregar (no refleja cambios de stock/desactivación). |
| **`ProductPurchaseControls` como componente cliente dedicado** | Encapsula selección de color, cantidad y agregar con feedback sin recarga; `ProductDetail` sigue siendo mayormente presentacional y se minimiza acoplamiento. | Mantener estado repartido entre `ColorSelector` y detalle con contratos frágiles. |
| **Reconciliación de ítems almacenados tras revalidación (ajustar/quitar) + avisos** | Cumple RF-11 y evita que el carrito conserve cantidades inválidas o líneas no vendibles. | Solo mostrar advertencia sin corregir cantidades/líneas (inconsistente con límites y disponibilidad). |

## 6. Estrategia de tests con `node --test`

| Prueba | Archivo | Cubre |
|---|---|---|
| Suma de cantidades: mismo `colorId` incrementa cantidad; distinto `colorId` crea nueva línea; respeta orden de incorporación | `tests/cart-logic.test.mjs` | RF-03, RF-04 |
| Límite de stock: al agregar y al actualizar no supera `availableStock`; resultado indica limitación/tope cuando aplica | `tests/cart-logic.test.mjs` | RF-04, RF-05, RF-12 |
| Cálculo del total: subtotales por línea y total (suma) correctos, valores enteros COP | `tests/cart-logic.test.mjs` | RF-14, criterio HU-14 |
| (Complementaria, pura) Conteo de unidades = suma de cantidades | `tests/cart-logic.test.mjs` | RF-06, RF-12, RF-13 |

- **Ejecución:** `npm.cmd test` (`node --experimental-strip-types --test`). Las pruebas de lógica son puras (sin `DATABASE_URL`).
- **Verificación manual (DoD):** flujo detalle → agregar (cantidad, aviso, contador sin recarga), carrito (revalidación/ajustes/avisos, «−»/«+»/«Quitar», totales COP, vacío «Ver catálogo», «Continuar con el pedido» deshabilitado), responsive 360 px/escritorio, y `npm.cmd run lint`, `npm.cmd run build`, `npm.cmd test` en verde.

## 7. Trazabilidad HU → RF
- HU-13: RF-01, RF-02, RF-03, RF-04, RF-05, RF-06, RF-07, RF-08
- HU-14: RF-09, RF-10, RF-11, RF-12, RF-13, RF-14, RF-15, RF-16
- Transversales: RNF-01 (360 px/escritorio), RNF-02 (sin reserva, fuente autoritativa), RNF-03 (COP), RNF-04 (solo id+cantidad en memoria)