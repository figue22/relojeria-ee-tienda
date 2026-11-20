# Plan 005 — HU-10, HU-12 y HU-31: Gestión de colores, stock por variante y desactivación de productos

Estado: implementado y verificado (T1–T8 completadas; lint, build, test y verificación manual en verde)

Spec: `specs/005-hu-10-12-31-stock-colores-admin/spec.md` (aprobada). Cubre HU-31 (RF-01–RF-07), HU-12 (RF-08–RF-12) y HU-10 (RF-13–RF-19), RNF-01–RNF-03. **Dependencias:** Spec 002 (HU-07) y Spec 003 (HU-08/09) implementadas.

## 1. Archivos y responsabilidades

| Archivo/ruta | Responsabilidad | RF/RNF |
|---|---|---|
| `prisma/schema.prisma` | Restricción de unicidad de color por producto `@@unique([productId, name])` para impedir nombres repetidos a nivel BD | RF-04, RNF-01 |
| `prisma/migrations/<timestamp>_add_color_unique_name_per_product/migration.sql` | Migración de esquema para la restricción de unicidad | RF-04 |
| `scripts/backfill-unique-colors.mjs` | Script de migración de datos idempotente: a cada producto existente sin colores le asigna un color `Único` con stock `0`; ejecutable en entornos existentes | RF-03 |
| `package.json`, `README.md` | Documentar/registrar ejecución del script de backfill (`products:backfill-colors` o similar) y notas de HU-10/12/31 | RF-03, DoD |
| `lib/admin/color-validation.ts` | Funciones puras de validación/normalización de colores y stock: nombre obligatorio (trim), stock entero ≥ 0, sin nombres duplicados dentro del producto (comparación normalizada), al menos un color cuando el producto es/queda activo | RF-01, RF-02, RF-04, RF-09, RNF-01 |
| `lib/admin/product-validation.ts` | Extender validación de producto para incluir estado visible/activo cuando aplique y componer reglas con colores (sin romper contratos existentes) | RF-02, RF-17, RNF-01 |
| `lib/admin/products.ts` | Datos admin: listado con `stockTotal` y detalle de stock por color; obtención de producto con colores e indicador de “en pedidos” por color; crear/editar producto persistiendo colores (crear/actualizar y rechazar/quitar solo los permitidos) y estado visible; desactivar/reactivar; consultas auxiliares para validar eliminación de colores con pedidos | RF-01, RF-02, RF-05, RF-08, RF-14, RF-15, RF-17, RNF-01 |
| `lib/stock.ts` | Operaciones de dominio de stock: cálculo de stock total y funciones atómicas `decrementColorStock`/`incrementColorStock` (para uso de pedidos en Sprint 4) que nunca dejan stock negativo, incluso en concurrencia | RF-10, RF-11, RF-16, RNF-03 |
| `app/admin/(panel)/products/actions.ts` | Server Actions protegidas (`requireAdmin`): crear/editar con colores, cambiar stock de un color, desactivar, reactivar; validan en servidor y devuelven mensajes claros (p.ej. color con pedidos no eliminable) | RF-01–RF-05, RF-07, RF-09, RF-13–RF-18, RNF-01 |
| `app/admin/(panel)/products/page.tsx` | Lista admin: muestra stock total y stock por color; botón "Quitar de la tienda" (activo) que abre diálogo de confirmación y "Activar" (inactivo) sin confirmación; muestra estado "Inactivo" | RF-08, RF-13, RF-14, RF-17, RNF-02 |
| `app/admin/(panel)/products/_components/DeactivateProductDialog.tsx` | Componente cliente (diálogo): título/texto/botones exactos (Cancelar con foco por defecto, "Quitar de la tienda" destructivo) y envío de acción de desactivación | RF-13, RNF-02 |
| `app/admin/(panel)/products/_components/ProductStatusActions.tsx` | Componente(s) cliente para acciones de fila (quitar de la tienda con confirmación, activar sin confirmación) integradas en lista | RF-13, RF-17 |
| `app/admin/(panel)/products/_components/ProductForm.tsx` | Formulario crear/editar: gestión de colores (agregar, editar nombre/stock, quitar), casilla "Visible en la tienda" (reactivación/visibilidad), mensajes claros; conserva reglas de imagen/datos existentes | RF-01, RF-02, RF-05, RF-09, RF-17, RNF-02 |
| `app/admin/(panel)/products/new/page.tsx`, `app/admin/(panel)/products/[id]/edit/page.tsx` | Cargar datos (producto con colores) y pasar props/acciones acordes; edición informa si no existe | RF-01, RF-17 |
| `lib/products.ts` | Catálogo/detalle público: incluir información de stock por color/total para exponer estado "Agotado" cuando todos los colores de un producto activo tienen stock 0 (catálogo y detalle); seguir excluyendo inactivos | RF-10, RF-12, RF-15, RF-06 |
| `components/catalog/ProductCard.tsx` | Mostrar indicador "Agotado" en catálogo cuando el producto activo no tiene stock disponible en ningún color | RF-10, RNF-02 |
| `components/product/ProductDetail.tsx` | Mantener/ajustar indicador "Agotado" coherente con colores reales y stock actual (selector ya muestra reales; detalle marca agotado si todos en 0) | RF-06, RF-10 |
| `tests/admin-color-validation.test.mjs` | Pruebas puras: validación de colores/stock y rechazo por nombre repetido dentro del producto | RF-04, RF-07, RF-09 |
| `tests/admin-color-removal.test.mjs` | Prueba con BD: intento de quitar un color asociado a pedidos es rechazado (no se elimina) | RF-05, RF-07 |
| `tests/stock-operations.test.mjs` | Prueba con BD: descuento/reposición atómica y **nunca stock negativo**, incluyendo dos descuentos concurrentes sobre el mismo color con stock limitado | RF-11, RNF-03 |
| `tests/catalog-inactive-product.test.mjs` | Prueba con BD/consulta: producto inactivo no aparece en el catálogo público | RF-15, RF-19 |
| `app/globals.css` | Estilos de diálogo, estados (Inactivo/Agotado), lista de stocks/colores y controles, utilizables desde 360 px | RF-08, RF-10, RF-13, RNF-02 |

> Cambios de esquema: restricción única `Color(productId,name)`. No se eliminan colores con `orderItems` asociados. Reposición por cancelación de pedido (Sprint 4) usará `incrementColorStock` sin exigir producto activo (RF-16).

## 2. Funciones puras (con `hoy`/`now` como parámetro)

- No hay reglas dependientes de fecha/hora en HU-10/12/31, por lo que no se requieren funciones con `hoy/now`.
- Funciones puras previstas (sin BD, sin red, sin efectos secundarios), principalmente en `lib/admin/color-validation.ts` y `lib/stock.ts` (cálculo):
  - `normalizeColorName(name): string` — trim y normalización consistente para comparación/almacenamiento. [RF-04]
  - `validateColorEntries(colors, { requireAtLeastOne }): { ok, data/errors }` — cada entrada con nombre no vacío y stock entero ≥ 0; detecta nombres duplicados dentro del producto (normalizados); exige ≥1 color cuando `requireAtLeastOne` es true. [RF-01, RF-02, RF-04, RF-09]
  - `computeTotalStock(colors: Array<{ stock: number }>): number` — suma de stocks por color. [RF-08, RF-10]
  - `isProductOutOfStock(colors: Array<{ stock: number }>): boolean` — reutiliza/coordina con `isAllOutOfStock` de `lib/product-detail.ts` (todos en 0 o sin stock disponible). [RF-10]

## 3. Algoritmo (pseudocódigo)

### Crear/editar producto con colores (HU-31)
1. Requerir sesión admin en server action. [RF-18, RNF-01]
2. Validar datos base de producto (nombre, descripción, precio, marca, imagen según caso) y `active/visible` solicitado. [RF-01, RNF-01]
3. Parsear y validar colores con `validateColorEntries` (`requireAtLeastOne` si activo). Rechazar nombres duplicados normalizados. [RF-01, RF-02, RF-04, RF-09]
4. Si es edición, cargar colores actuales con indicador de uso en pedidos (`orderItems`).
5. Determinar eliminaciones: colores existentes no presentes en la entrada. Si alguno tiene pedidos asociados → rechazar con mensaje claro (“no se puede quitar, solo puede dejar su stock en 0”). [RF-05, RF-07]
6. En transacción: actualizar/crear producto y sincronizar colores (actualizar existentes, crear nuevos, eliminar solo los permitidos sin pedidos) respetando unicidad BD. [RF-01, RF-04, RF-05]
7. Revalidar rutas afectadas (catálogo, detalle, admin). [RF-12]

### Cambiar stock de un color (HU-12)
1. Requerir sesión admin; validar `stock` entero ≥ 0. [RF-09, RF-18]
2. Actualizar stock del color y revalidar tienda/admin para reflejo inmediato. [RF-12]

### Operaciones atómicas de stock (HU-12, soporte RF-16)
1. **Descontar** `amount > 0`: ejecutar actualización atómica condicional `WHERE id = colorId AND stock >= amount` decrementando `stock = stock - amount` (en transacción/operación única); si no afecta filas, rechazar por stock insuficiente (nunca negativo). [RF-11, RNF-03]
2. **Reponer** `amount > 0`: incrementar `stock = stock + amount` atómicamente (sin requerir producto activo). [RF-16]
3. API exportada en `lib/stock.ts` para uso interno y futuro (Sprint 4).

### Desactivar/reactivar producto (HU-10)
1. **Desactivar:** requerir admin, confirmar en UI; server action marca `active=false` (sin borrar). [RF-13, RF-14, RF-18]
2. **Reactivar (lista):** requerir admin, acción directa sin confirmación marca `active=true` (producto debe cumplir regla de ≥1 color). [RF-17, RF-18]
3. **Reactivar/visibilidad (formulario):** casilla "Visible en la tienda" actualiza `active` respetando RF-02. [RF-17]
4. Efectos: catálogo/consultas públicas filtran `active=true` (ya aplicado) → inactivo desaparece de catálogo/búsqueda y detalle responde "no encontrado". [RF-15]

### Backfill de colores Sprint 2 (HU-31, RF-03)
1. Script idempotente: buscar productos sin colores (`colors` ninguno) y crear para cada uno color `{ name: "Único", stock: 0 }`.
2. Seguro de re-ejecutar (no duplica si ya tienen colores); documentado para entornos existentes.

## 4. Interfaz

- **Lista admin `/admin/products` (protegida):** por producto muestra foto, nombre, marca, precio, stock total y desglose de stock por color, y estado (Activo/Inactivo). Si activo: botón "Quitar de la tienda" que abre diálogo de confirmación. Si inactivo: estado "Inactivo" y acción "Activar" sin confirmación. Responsive ≥360 px. [RF-08, RF-13, RF-17]
- **Diálogo de desactivación:** título `¿Quitar [nombre del producto] de la tienda?`; texto `Dejará de verse en el catálogo. Los pedidos anteriores no cambian. Puedes volver a activarlo cuando quieras.`; botones `Cancelar` (foco por defecto) y `Quitar de la tienda` (destructivo). [RF-13]
- **Formulario crear/editar:** campos actuales + gestión de colores (agregar/editar/quitar, nombre y stock por color) y casilla "Visible en la tienda". Muestra errores claros (duplicado, color con pedidos no eliminable, requiere ≥1 color si activo, stock entero ≥0). [RF-01, RF-02, RF-05, RF-09, RF-17]
- **Tienda (catálogo/detalle):** producto activo con todos los colores en 0 aparece "Agotado" (catálogo y detalle); colores con stock 0 se muestran "Agotado" (HU-05 selector). Producto inactivo: ausente de catálogo y detalle "no encontrado". [RF-06, RF-10, RF-15]

## 5. Decisiones justificadas (y alternativa descartada)

| Decisión | Justificación | Alternativa descartada |
|---|---|---|
| **Restricción `@@unique([productId, name])` + validación servidor normalizada** | Cumple RF-04 (“la base de datos lo impide”) y evita duplicados por condición de carrera; validación da mensaje claro | Solo validación en app (no garantiza a nivel BD) |
| **Stock atómico con actualización condicional en BD (`stock >= amount` al descontar)** en `lib/stock.ts` | Garantiza RNF-03/RF-11 (nunca negativo, incluso concurrente) y es reutilizable para Sprint 4; fácil de probar con concurrencia | Leer stock y luego actualizar en pasos separados sin condición atómica (race condition) o bloquear en aplicación (frágil) |
| **Script de backfill idempotente (`scripts/backfill-unique-colors.mjs`)** aparte de migración de esquema | RF-03 exige mecanismo ejecutable en entornos existentes y seguro de re-ejecutar; separa DDL de datos | Solo migración SQL con datos embebidos difícil de re-ejecutar/ajustar o edición manual (error-prone) |
| **Sincronización de colores por diff (crear/actualizar/eliminar permitidos) en transacción** | Permite add/edit/remove en un solo guardado (RF-01) y bloquea eliminación de colores con pedidos (RF-05) con estado consistente | Endpoints/acciones separadas por cada operación de color (más complejidad de UI/estado) o borrado en cascada ignorando pedidos (viola regla) |
| **Acciones de lista (quitar/activar) como componentes cliente con server actions** | Requiere diálogo de confirmación y feedback sin perder simplicidad de App Router; mantiene verificación de sesión en servidor (RF-18) | Manejar todo por formularios full-page sin diálogo (peor UX frente a RF-13) o lógica solo cliente (inseguro) |
| **Indicador “Agotado” en catálogo derivado de stocks de colores (consulta incluye colores/aggregate)** | Refleja RF-10 y cambios sin espera (RF-12) con fuente en BD; coherente con detalle | Campo denormalizado de agotado sin sincronización fiable |

## 6. Estrategia de tests con `node --test`

| Prueba | Archivo | Cubre |
|---|---|---|
| Validación pura: colores con nombre/stock válidos, rechazo de nombre duplicado en producto y de stock no entero/negativo; exige ≥1 color si activo | `tests/admin-color-validation.test.mjs` | RF-02, RF-04, RF-07, RF-09, RNF-01 |
| Intento de quitar un color asociado a pedidos es rechazado (color persiste) | `tests/admin-color-removal.test.mjs` (BD, setup/teardown controlado) | RF-05, RF-07 |
| Operaciones atómicas: descuento/reposición correctos y **nunca negativo**; escenario concurrente (dos descuentos simultáneos sobre stock limitado) deja stock coherente ≥0 y no descuenta más del disponible | `tests/stock-operations.test.mjs` (BD) | RF-11, RF-16, RNF-03 |
| Producto inactivo no aparece en catálogo público | `tests/catalog-inactive-product.test.mjs` (BD o capa de consulta según viabilidad) | RF-15, RF-19 |

- **Ejecución:** `npm.cmd test` (`node --experimental-strip-types --test`). Pruebas con BD requieren `DATABASE_URL` y datos de prueba aislados con limpieza (patrón `tests/product-price-isolation.test.mjs`).
- **Verificación manual (DoD):** UI admin (colores en crear/editar, mensajes RF-05/duplicados, stock total/por color, cambio de stock visible en tienda, diálogo “Quitar de la tienda” y “Activar”), responsive 360 px/escritorio, `npm.cmd run lint/build/test` en verde, y despliegue/verificación en vista previa.

## 7. Trazabilidad HU → RF
- HU-31: RF-01, RF-02, RF-03, RF-04, RF-05, RF-06, RF-07
- HU-12: RF-08, RF-09, RF-10, RF-11, RF-12
- HU-10: RF-13, RF-14, RF-15, RF-16, RF-17, RF-18, RF-19
- Transversales: RNF-01 (validación servidor), RNF-02 (360 px/escritorio), RNF-03 (atomicidad de stock)
