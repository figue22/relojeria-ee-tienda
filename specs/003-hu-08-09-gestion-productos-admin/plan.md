# Plan 003 — HU-08 y HU-09: Gestión de productos en el panel de administración

Estado: implementado

Spec: `specs/003-hu-08-09-gestion-productos-admin/spec.md` (aprobada). Cubre HU-08 y HU-09 (RF-01 a RF-11, RNF-01, RNF-02). **Dependencia:** Spec 002 (HU-07) implementada.

## 1. Archivos y responsabilidades

| Archivo/ruta | Responsabilidad | RF/RNF |
|---|---|---|
| `package.json` | Agregar dependencia de almacenamiento de imágenes (Cloudinary SDK) si no existe | RF-05, RNF-01 |
| `.env.example`, `README.md` | Documentar variables del servicio de imágenes y uso del módulo de productos en admin | RF-05, RNF-01, DoD |
| `next.config.mjs` | Permitir origen remoto de imágenes del servicio de almacenamiento (p. ej. `res.cloudinary.com`) además de los existentes, para `next/image` | RF-05, RF-07, RF-10 |
| `lib/admin/products.ts` | Lógica de dominio/consultas de productos para admin: listado con búsqueda y paginación, obtención por id, creación y actualización (solo campos del alcance), sin exponer secretos | RF-01, RF-05, RF-06, RF-07, RF-08, RF-09, RF-10, RF-11 |
| `lib/admin/product-validation.ts` | Funciones puras de validación y normalización de datos de producto (nombre, descripción, precio COP entero > 0, marca existente/seleccionada, reglas de imagen) y construcción de errores claros | RF-01, RF-02, RF-04, RF-09, RF-11, RNF-01 |
| `lib/admin/product-image.ts` | Validación pura de metadatos de archivo (tipo JPG/PNG/WebP, tamaño <= 5 MB) y helpers para rechazo en servidor; contrato de subida que recibe URL resultante | RF-03, RF-04, RNF-01 |
| `lib/storage/images.ts` | Adaptador server-side de subida al servicio externo (Cloudinary): recibe archivo/buffer válido, sube y devuelve URL; usa secretos de entorno, nunca los expone al cliente | RF-05, RNF-01 |
| `lib/catalog.ts` | Reutilizar/extender helpers puros de paginación/rango si aplica al listado admin (sin duplicar lógica) | RF-07 |
| `app/admin/(panel)/products/page.tsx` | Página de listado admin: muestra foto, nombre, marca, precio y estado; búsqueda, paginación y acceso a crear/editar; protegida por layout/guards de admin | RF-07, RF-08, RNF-02 |
| `app/admin/(panel)/products/new/page.tsx` | Página de creación con formulario (nombre, descripción, precio COP entero > 0, marca de lista, imagen) y vista previa de imagen antes de guardar | RF-01, RF-03, RNF-02 |
| `app/admin/(panel)/products/[id]/edit/page.tsx` | Página de edición: carga datos actuales, formulario prellenado; permite conservar imagen anterior si no se sube nueva | RF-08, RF-09, RNF-02 |
| `app/admin/(panel)/products/actions.ts` | Server Actions de crear/actualizar: exigen sesión admin, validan en servidor (datos y archivo), rechazan inválidos con mensajes claros, suben imagen solo cuando corresponde, persisten y devuelven estado/éxito | RF-01–RF-06, RF-08–RF-11, RNF-01, RNF-02 |
| `app/admin/(panel)/products/_components/*` | Componentes UI del módulo (formulario, selector de marca, input de imagen con vista previa, tabla/lista, búsqueda, paginación, mensajes de error/éxito) reutilizables entre crear/editar | RF-01, RF-02, RF-03, RF-07, RF-08, RNF-02 |
| `app/admin/(panel)/page.tsx` o navegación del panel | Enlace/entrada a “Productos” dentro del panel (mínimo, coherente con layout existente) | RF-07 |
| `lib/products.ts` | Sin cambios de contrato público salvo los necesarios; el catálogo público sigue mostrando solo `active=true` y debe reflejar creaciones/cambios al consultar BD (ya `force-dynamic`) | RF-06, RF-10 |
| `prisma/seed.js` (ajuste menor si aplica) | Mantener datos de ejemplo coherentes; no requerido por HU-08/09 salvo compatibilidad | — |
| `tests/product-validation.test.mjs` | Pruebas de validaciones puras de producto y precio (HU-08/HU-09) | RF-01, RF-02, RF-11 |
| `tests/product-image-validation.test.mjs` | Pruebas de rechazo de archivos no permitidos por tipo/tamaño (HU-08) | RF-03, RF-04 |
| `tests/product-price-isolation.test.mjs` | Prueba que verifica que cambiar el precio del producto no altera `unitPrice` de ítems de pedidos ya creados (HU-09), con datos controlados | RF-11 |

> Nota: no se crean modelos/migraciones nuevas salvo que una necesidad verificable lo exija; el esquema actual (`Product`, `Brand`, `Order`, `OrderItem`) ya soporta el alcance. Colores/stock por variante en formularios quedan fuera (HU-10/HU-31).

## 2. Funciones puras (con `hoy`/`now` como parámetro)

- No hay reglas de negocio dependientes de fecha/hora en HU-08/HU-09, por lo que no se requieren funciones que reciban `hoy/now`.
- Funciones puras previstas (sin BD, sin red, sin efectos secundarios):
  - `validateProductInput(input, options): { ok: true, data } | { ok: false, errors }` — valida nombre, descripción, `price` entero COP > 0, `brandId` presente; normaliza strings. [RF-01, RF-02, RF-11]
  - `validateProductImage(fileMeta, { required }): { ok: true } | { ok: false, error }` — acepta solo JPG/PNG/WebP y tamaño <= 5 MB; si `required=false` permite ausencia (edición sin cambio). [RF-03, RF-04, RF-09]
  - Reutilización de `normalizePagination`/`getPageRange` de `lib/catalog.ts` para listado admin. [RF-07]

## 3. Algoritmo (pseudocódigo)

### Crear producto (HU-08)
1. Verificar sesión de administrador en server action/página protegida; si no, denegar (depende de Spec 002). [RF-01, RNF-01]
2. Recibir campos (`name`, `description`, `price`, `brandId`) y archivo de imagen.
3. `validateProductInput(...)` y `validateProductImage(fileMeta, { required: true })` en servidor; si falla, retornar errores claros y **no** guardar ni subir. [RF-02, RF-03, RF-04]
4. Verificar que `brandId` corresponde a una marca existente.
5. Subir imagen válida al servicio externo y obtener `imageUrl`. [RF-05]
6. Crear `Product` con `imageUrl`, `active=true` y datos validados; confirmar persistencia. [RF-05]
7. Retornar éxito; el catálogo público (`active=true`) lo mostrará en la siguiente consulta. [RF-06]

### Listar productos en panel (HU-09)
1. Verificar sesión admin. [RF-07]
2. Leer parámetros `q` (búsqueda) y `page/skip` (paginación).
3. Consultar BD con filtros por término (p. ej. nombre/marca según implementación) y paginación estable; incluir foto, nombre, marca, precio, estado (`active`). [RF-07]
4. Renderizar lista; si no hay resultados, mostrar estado claro. [caso límite]

### Editar producto (HU-09)
1. Verificar sesión admin y cargar producto por id; si no existe, informar “no se encontró”. [RF-08]
2. Mostrar formulario prellenado con datos actuales. [RF-08]
3. Al guardar: `validateProductInput(...)`; `validateProductImage(fileMeta, { required: false })`. Si inválido, errores claros sin guardar. [RF-02, RF-04]
4. Si hay nueva imagen válida, subir y usar nueva `imageUrl`; si no, conservar `imageUrl` anterior. [RF-09]
5. Actualizar solo campos permitidos del producto (`name`, `description`, `price`, `brandId`, `imageUrl` cuando cambie). **No** modificar registros `OrderItem`. [RF-10, RF-11]
6. Retornar éxito; tienda refleja cambios al consultar BD. [RF-10]

### Aislamiento de precio histórico (RF-11)
1. `OrderItem.unitPrice` se establece al crear el pedido (fuera de este alcance) y no tiene relación de actualización desde `Product`.
2. La operación de edición actualiza únicamente la entidad `Product`; pruebas con datos controlados confirman que `OrderItem.unitPrice` permanece igual tras cambiar `Product.price`.

## 4. Interfaz

- **Panel (protegido, sesión válida):**
  - `/admin/products`: lista con foto, nombre, marca, precio (COP) y estado, búsqueda y paginación; acciones para crear y editar. Estado vacío/sin resultados claro.
  - `/admin/products/new`: formulario de creación (nombre, descripción, precio COP entero > 0, marca desde lista, imagen con vista previa) y mensajes claros de error/éxito.
  - `/admin/products/[id]/edit`: formulario de edición prellenado; imagen opcional (conserva la anterior si no se cambia).
- **Feedback:** mensajes en español, claros y específicos de validación; éxito visible al guardar/crear.
- **Responsive:** formularios y listado utilizables desde 360 px y escritorio (RNF-02), coherentes con estilos admin existentes.
- **Navegación:** acceso a “Productos” desde el panel admin.

## 5. Decisiones justificadas (y alternativa descartada)

| Decisión | Justificación | Alternativa descartada |
|---|---|---|
| **Cloudinary** como servicio de almacenamiento (SDK server-side, URL en BD) | Stack aprobado (constitución/README), variables ya previstas en `.env.example`, integración directa desde server actions sin exponer secretos | Supabase Storage (también válido, pero no hay cliente/config presente; Cloudinary alinea con env actual) o almacenar binarios en BD (ineficiente/no contemplado) |
| **Server Actions** para crear/editar con validación en servidor | Consistente con App Router/Next 14 del proyecto, permite verificar sesión y validar archivos/datos antes de persistir/subir (RNF-01, RF-02, RF-04) | Route handlers API separados para todo el flujo (más superficie sin beneficio claro aquí) o validación solo en cliente (insegura) |
| **Validación de imagen por tipo MIME/extensión permitida y tamaño en servidor** además de restricción en cliente | El servidor es la autoridad; el cliente solo mejora UX (vista previa). Cumple RF-03/RF-04 | Confiar solo en `accept`/cliente (bypass trivial) |
| **No gestionar colores/stock en formularios** y no forzar creación de variantes | Respeta fuera de alcance acordado (HU-10/HU-31); evita inventar UX/datos | Crear variantes por defecto o UI de colores ahora (fuera de spec) |
| **Listado admin con consulta paginada y búsqueda en BD** (`force-dynamic`/sin cache obsoleta) | Datos actuales, escalable y alineado a RF-07 | Cargar todos los productos en cliente (no escala) |
| **Prueba RF-11 con datos controlados en BD (Order/OrderItem existentes)** ejecutada en entorno con `DATABASE_URL` de pruebas | Verifica el comportamiento real exigido (precio histórico intacto) | Solo prueba unitaria mockeada que no ejercita persistencia (no demuestra el criterio) |

## 6. Estrategia de tests con `node --test`

| Prueba | Archivo | Cubre |
|---|---|---|
| Validación de entrada: nombre/descr/precio entero > 0/marca requerida, normalización y errores claros | `tests/product-validation.test.mjs` | RF-01, RF-02, RF-11 (reglas de precio) |
| Rechazo de imagen: formatos distintos de JPG/PNG/WebP y tamaño > 5 MB; aceptación de válidos; imagen opcional en edición | `tests/product-image-validation.test.mjs` | RF-03, RF-04, RF-09 |
| Aislamiento de precio: tras actualizar precio de producto, `OrderItem.unitPrice` de pedidos ya creados no cambia (datos controlados) | `tests/product-price-isolation.test.mjs` | RF-11 |

- **Ejecución:** `npm.cmd test` (`node --experimental-strip-types --test`), consistente con el proyecto.
- **Notas:**
  - Las pruebas de validación/imagen deben ser puras (sin red/BD). 
  - La prueba de RF-11 requiere base de datos disponible (`DATABASE_URL`); se implementará de forma determinista (setup/teardown de registros de prueba) y se documentará su prerrequisito. Si el entorno CI no provee BD, deberá condicionarse explícitamente según infraestructura disponible, sin omitir el criterio de la spec.
  - Subida real a Cloudinary, vista previa en navegador y responsive (360 px/escritorio) se verifican manualmente en entorno de pruebas (DoD).

## 7. Trazabilidad HU → RF
- HU-08: RF-01, RF-02, RF-03, RF-04, RF-05, RF-06
- HU-09: RF-07, RF-08, RF-09, RF-10, RF-11
- Transversales: RNF-01 (validación servidor/secretos), RNF-02 (360 px/escritorio)
