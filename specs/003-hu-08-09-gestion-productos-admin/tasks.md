# Tareas 003 — HU-08 y HU-09: Gestión de productos en el panel de administración

Estado: completada

Spec: `specs/003-hu-08-09-gestion-productos-admin/spec.md` (implementada) · Plan: `specs/003-hu-08-09-gestion-productos-admin/plan.md` (aprobado)

- [x] **T1. Configurar dependencias y entorno de almacenamiento de imágenes.** RF-05, RNF-01
  - Hecho cuando: la dependencia de Cloudinary está instalada; `.env.example` y `README.md` documentan las variables del servicio de imágenes y el uso del módulo; `next.config.mjs` permite el origen remoto del servicio para `next/image` sin exponer secretos en el repositorio.

- [x] **T2. Implementar validación pura de datos de producto con pruebas.** RF-01, RF-02
  - Hecho cuando: `lib/admin/product-validation.ts` valida y normaliza nombre, descripción, precio COP entero mayor a cero y marca seleccionada, devolviendo errores claros; `tests/product-validation.test.mjs` pasa con `node --test`.

- [x] **T3. Implementar validación pura de imagen con pruebas.** RF-03, RF-04, RF-09
  - Hecho cuando: `lib/admin/product-image.ts` acepta solo JPG/PNG/WebP de hasta 5 MB, rechaza formato/tamaño no permitidos con error claro y permite ausencia de imagen cuando no es obligatoria (edición sin cambio); `tests/product-image-validation.test.mjs` pasa con `node --test`.

- [x] **T4. Implementar adaptador server-side de subida de imágenes.** RF-05, RNF-01
  - Hecho cuando: `lib/storage/images.ts` sube un archivo válido al servicio de almacenamiento usando secretos de entorno y retorna la URL resultante, sin exponer credenciales al cliente.

- [x] **T5. Implementar capa de datos de productos para administración.** RF-05, RF-06, RF-07, RF-08, RF-09, RF-10, RF-11
  - Hecho cuando: `lib/admin/products.ts` permite listar productos con búsqueda y paginación (foto, nombre, marca, precio, estado), obtener por id, crear producto activo guardando solo la URL de imagen y actualizar datos conservando la imagen anterior si no se envía una nueva, sin modificar `OrderItem`.

- [x] **T6. Implementar server actions protegidas de crear y editar producto.** RF-01, RF-02, RF-03, RF-04, RF-05, RF-06, RF-08, RF-09, RF-10, RF-11, RNF-01, RNF-02
  - Hecho cuando: `app/admin/(panel)/products/actions.ts` exige sesión de administrador, valida datos y archivo en servidor, rechaza entradas inválidas con mensajes claros sin guardar, sube imagen solo cuando corresponde, persiste cambios válidos y retorna estado de éxito/error.

- [x] **T7. Crear listado de productos en el panel con búsqueda, paginación y navegación.** RF-07, RF-08, RNF-02
  - Hecho cuando: `/admin/products` (protegida) muestra foto, nombre, marca, precio y estado con búsqueda y paginación, presenta estados claros para listado vacío o sin resultados, permite acceder a crear/editar y es utilizable desde 360 px; el panel incluye acceso a "Productos".

- [x] **T8. Crear formularios de creación y edición de productos.** RF-01, RF-02, RF-03, RF-06, RF-08, RF-09, RF-10, RNF-02
  - Hecho cuando: `/admin/products/new` y `/admin/products/[id]/edit` (protegidas) permiten crear/editar con campos requeridos y marca seleccionable, muestran vista previa de imagen antes de guardar, mensajes claros de validación/éxito, conservan la imagen anterior si no se sube una nueva, informan si el producto a editar no existe y son utilizables desde 360 px; productos creados/actualizados se reflejan en la tienda.

- [x] **T9. Verificar aislamiento de precio histórico y cierre de la implementación.** RF-11, DoD, RNF-01, RNF-02
  - Hecho cuando: `tests/product-price-isolation.test.mjs` verifica con datos controlados que cambiar el precio de un producto no altera `unitPrice` de ítems de pedidos ya creados; `npm run lint`, `npm run build` y `npm test` pasan; documentación afectada actualizada. Verificación manual (crear/editar, rechazo de archivos no permitidos, 360 px/escritorio) completada por el usuario.