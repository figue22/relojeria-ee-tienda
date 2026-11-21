# Plan 007 — HU-15: Carrito persistente

Estado: implementado y verificado

Spec: `specs/007-hu-15-carrito-persistente/spec.md` (aprobada). Cubre HU-15 (RF-01–RF-09), RNF-01–RNF-04. **Dependencias:** Spec 006 (HU-13/HU-14, carrito en memoria con `CartProvider`, `lib/cart.ts`, `CartPageContent` y revalidación vía `getCartVariants`). HU-16/HU-18 implementarán checkout/pedido; este plan expone el vaciado del carrito ante guardado exitoso y su conservación ante fallo.

## 1. Archivos y responsabilidades

| Archivo/ruta | Responsabilidad | RF/RNF |
|---|---|---|
| `lib/cart-storage.ts` | Lógica pura (sin DOM, sin React) de persistencia: clave y versión del formato, TTL 7 días, serialización del carrito (`colorId`+cantidad + metadatos versión/fecha) y parseo/validación con `now` para caducidad, datos dañados o versión incompatible (reinicio vacío sin error). | RF-01, RF-03, RF-04, RF-07, RF-09, RNF-03, RNF-04 |
| `lib/cart.ts` | Sin cambios de contrato funcional; se reutilizan tipos/operaciones (`CartStoredItem`, conteo) y se mantiene como fuente de la forma de ítems almacenados. | RF-01, RNF-03 |
| `components/cart/CartProvider.tsx` | Extiende el estado en memoria con hidratación desde almacenamiento, persistencia en cada modificación, detección de almacenamiento no disponible (modo memoria), escucha de `storage` para sincronizar otras pestañas, y operación `clearCart()` para HU-18. Expone estado de hidratación y disponibilidad de persistencia. | RF-01–RF-08, RNF-01, RNF-04 |
| `components/cart/CartPersistenceNotice.tsx` | Componente cliente que muestra aviso claro cuando no es posible persistir (carrito en memoria, se perderá al cerrar). | RF-08, RNF-04 |
| `app/layout.tsx` | Integra el aviso de persistencia no disponible dentro del `CartProvider` (visible en la tienda) sin alterar la shell. | RF-08 |
| `components/cart/CartPageContent.tsx` | Ajusta el flujo de carga/revalidación para esperar la hidratación, validar el carrito restaurado/sincronizado contra el servidor y mantener contenido/contador coherentes (incluida llegada de cambios por otra pestaña). | RF-03, RF-05, RF-09, RF-11 (006), RNF-01, RNF-02 |
| `components/layout/Header.tsx` | Sin cambios de lógica propios; refleja el contador provisto por el contexto ya sincronizado. | RF-05 |
| `app/globals.css` | Estilos del aviso de persistencia no disponible, utilizables desde 360 px y escritorio. | RNF-01, RF-08 |
| `tests/cart-storage.test.mjs` | Pruebas automáticas (`node --test`) de caducidad y de datos dañados/versión anterior o incompatible. | Criterios de finalización, RF-04, RF-07 |
| `README.md`, `MEMORY.md`, `specs/007-hu-15-carrito-persistente/{spec,plan,tasks}.md` | Estado, alcance y notas de HU-15. | DoD |

> Sin cambios de esquema Prisma ni nuevas dependencias. No se persisten nombres, precios, marcas, fotos ni datos personales del cliente.

## 2. Funciones puras (con `now` como parámetro)

Definidas en `lib/cart-storage.ts` (sin acceso a `localStorage`, red, BD ni React):

- `const CART_STORAGE_KEY`, `const CART_STORAGE_VERSION`, `const CART_TTL_MS` (7 días en ms). [RF-01, RF-04]
- `serializeCart(items: CartStoredItem[], now: number): string` — produce JSON con `{ version: CART_STORAGE_VERSION, updatedAt: now, items }` conteniendo solo `colorId` (string no vacío) y `quantity` (entero > 0) por línea, preservando orden. [RF-01, RF-02, RF-09, RNF-03]
- `parseStoredCart(raw: string | null, now: number): { status: "ok"; items: CartStoredItem[] } | { status: "empty"; reason: "missing" | "expired" | "invalid" | "incompatible" }` — `missing` si `raw` nulo/vacío; `invalid` si JSON/estructura/tipos corruptos; `incompatible` si `version !== CART_STORAGE_VERSION`; `expired` si `now - updatedAt > CART_TTL_MS`; `ok` con ítems saneados en caso válido no caducado. Nunca lanza por datos malformados. [RF-03, RF-04, RF-07, RNF-04]
- (Auxiliar) `isCartExpired(updatedAt: number, now: number): boolean` o lógica equivalente usada por `parseStoredCart`. [RF-04]

## 3. Algoritmo (pseudocódigo)

### Hidratación inicial (al montar el provider)
1. Detectar disponibilidad de almacenamiento intentando una operación de escritura/lectura/eliminación de prueba en `localStorage` dentro de `try/catch`; fijar `storageAvailable` y `hydrated=false`.
2. Si disponible, leer `raw = localStorage.getItem(CART_STORAGE_KEY)` y calcular `result = parseStoredCart(raw, Date.now())`.
3. Si `result.status === "ok"` → `items = result.items`; si `empty` → `items = []` (y, si había `raw` inválido/expirado/incompatible, limpiar la clave para dejar estado consistente). [RF-03, RF-04, RF-07]
4. Si no disponible → `items = []` (estado en memoria) y mantener `storageAvailable=false`. [RF-08]
5. Marcar `hydrated=true`.

### Persistencia ante cambios (RF-02)
1. Tras la hidratación, ante cada actualización efectiva del carrito (agregar, cambiar cantidad, quitar, `replaceItems` por ajustes/revalidación o `clearCart`):
   - si `storageAvailable`, escribir `localStorage.setItem(CART_STORAGE_KEY, serializeCart(itemsActuales, Date.now()))` (actualiza `updatedAt`, renovando la ventana de 7 días).
   - si carrito vacío por `clearCart`/estado vacío, persistir representación vacía o eliminar clave de forma consistente con el parseo.
2. No persistir antes de completar la hidratación para evitar sobrescribir datos válidos almacenados.

### Sincronización entre pestañas (RF-05)
1. Suscribirse al evento `storage` del `window` para `CART_STORAGE_KEY`.
2. Al recibir cambio: `result = parseStoredCart(event.newValue, Date.now())`; si `ok` actualizar `items` en memoria al contenido recibido; si `empty` dejar carrito vacío.
3. Evitar bucles: la escritura en la misma pestaña no dispara `storage`; al aplicar cambios externos comparar con estado actual para no reprocesar innecesariamente.

### Carrito y revalidación (`CartPageContent`)
1. Esperar `hydrated`; mientras no esté listo, mostrar estado de carga sin asumir carrito vacío definitivo. [RF-03]
2. Con `hydrated`: si no hay ítems, mostrar vacío (y avisos previos si aplican). Si hay ítems, consultar `getCartVariants` en una sola operación, construir líneas/avisos y, si hay ajustes, sincronizar ítems almacenados (`replaceItems`), lo que dispara persistencia. [RF-09, RNF-02]
3. Si el conjunto de ítems cambia por sincronización externa mientras la página está activa, volver a ejecutar la validación/reconciliación contra el servidor para reflejar contenido correcto (precios/nombres/stock actuales) y mantener contador coherente. [RF-05, RF-09]

### Guardado de pedido (HU-18, soporte)
- `clearCart()`: vacía ítems en memoria y elimina/actualiza la persistencia. HU-18 lo invocará solo cuando el guardado del pedido sea exitoso; ante fallo no se invoca y el carrito se conserva. [RF-06]

### Almacenamiento no disponible (RF-08)
- Operar solo en memoria durante la sesión de página y mostrar `CartPersistenceNotice` con mensaje claro de que se perderá al cerrar.

## 4. Interfaz

- **Aviso de persistencia no disponible:** mensaje claro visible (p. ej. banner/aviso) indicando que el carrito funciona en memoria y se perderá al cerrar la página, cuando `storageAvailable` es falso. [RF-08]
- **Comportamiento visible existente:** contador del encabezado y contenido de `/carrito` se restauran al recargar (si válido) y se sincronizan entre pestañas sin recarga; flujos de HU-13/HU-14 (agregar, controles, avisos, totales COP, revalidación) se conservan. [RF-03, RF-05, RNF-01]
- **Responsive:** aviso y vistas afectadas utilizables desde 360 px y en escritorio. [RNF-01]

## 5. Decisiones justificadas (y alternativa descartada)

| Decisión | Justificación | Alternativa descartada |
|---|---|---|
| **Lógica de formato/caducidad en `lib/cart-storage.ts` pura con `now`** | Permite probar caducidad y datos dañados/versión incompatible con `node --test` sin navegador ni mocks complejos; cumple regla de funciones puras dependientes de tiempo. | Implementar parseo/expiración directo en el provider (difícil de probar de forma determinista). |
| **`localStorage` + evento `storage` para sync entre pestañas** | API estándar del navegador, adecuada para mismo origen y sin backend; cubre RF-05. | `BroadcastChannel` como única vía (no imprescindible; `storage` satisface el criterio) o polling (innecesario). |
| **Caducidad de 7 días renovada en cada actualización (`updatedAt = now`)** | Alineado a “carrito caduca a los 7 días” desde la última actividad, evitando perder carritos activos; modelado explícito y probado con `now`. | Expiración fija desde creación aunque el usuario siga usando el carrito (menos consistente con uso activo). |
| **Reinicio silencioso ante inválido/expirado/incompatible y fallback en memoria ante storage no disponible** | Cumple RF-07/RF-08/RNF-04: sin errores técnicos y con aviso solo en el caso exigido (no persistible). | Mostrar errores técnicos o bloquear el carrito cuando hay datos corruptos o modo privado. |
| **`clearCart()` en contexto y persistencia condicionada a hidratación** | Soporta RF-06 para HU-18 y evita sobrescribir almacenamiento válido antes de restaurar (condición de carrera de montaje). | Limpiar almacenamiento desde código de pedido sin API común o persistir durante la carga inicial. |

## 6. Estrategia de tests con `node --test`

| Prueba | Archivo | Cubre |
|---|---|---|
| Caducidad: carrito válido dentro de 7 días se restaura; con antigüedad mayor a 7 días (`now - updatedAt > TTL`) se descarta como vacío | `tests/cart-storage.test.mjs` | RF-04 |
| Datos dañados/ilegibles: JSON corrupto o estructura/tipos inválidos → resultado vacío sin lanzar | `tests/cart-storage.test.mjs` | RF-07, RNF-04 |
| Versión anterior/incompatible: `version` distinta a la actual → resultado vacío | `tests/cart-storage.test.mjs` | RF-07 |
| (Complementaria, pura) Serialización guarda solo `colorId` y `quantity` con versión/`updatedAt` | `tests/cart-storage.test.mjs` | RF-01, RNF-03 |

- **Ejecución:** `npm.cmd test` (`node --experimental-strip-types --test`). Pruebas puras (sin `localStorage` real ni `DATABASE_URL`).
- **Verificación manual (DoD):** restauración tras recarga (≤7 días), expiración simulada/forzada, sync entre pestañas (contenido y contador), vaciado/conservación según resultado de pedido cuando aplique, datos dañados/versión vieja → vacío sin errores, modo sin persistencia → funciona en memoria con aviso, responsive 360 px/escritorio, y `npm.cmd run lint`, `npm.cmd run build`, `npm.cmd test` en verde.

## 7. Trazabilidad HU → RF
- HU-15: RF-01, RF-02, RF-03, RF-04, RF-05, RF-06, RF-07, RF-08, RF-09
- Transversales: RNF-01 (UI/compatibilidad con HU-13/HU-14), RNF-02 (sin reserva, fuente autoritativa), RNF-03 (solo `colorId`, cantidad y metadatos técnicos), RNF-04 (tolerancia a fallos/sin errores técnicos)
