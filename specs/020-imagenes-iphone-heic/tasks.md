# Tareas 020 — Imágenes de iPhone en el panel

- [x] **T1. Crear funciones puras de preparación de imagen (`lib/image-prep.ts`) y sus pruebas.** RF-3, RF-4, RF-5
  - Hecho cuando: `tests/image-prep.test.mjs` cubre redimensión proporcional, sin agrandar, nombres `.jpg`/`.png`, límite de 4 MiB y mensajes en español; `npm.cmd test` pasa en verde con las pruebas nuevas.

- [x] **T2. Agregar `heic-to` y crear `lib/client/prepare-image-file.ts`.** RF-1, RF-2, RF-3, RF-4, RF-5, RF-6, RF-8
  - Hecho cuando: HEIC/HEIF se detecta por MIME/extensión o bytes, se convierte con importación dinámica a bitmap, se redimensiona según el caso, se codifica una sola vez, se liberan bitmap/canvas y se devuelve un `File` preparado o `ImagePrepError`.

- [x] **T3. Crear `lib/client/usePreparedImageInput.ts`.** RF-1, RF-5, RF-6, RF-8
  - Hecho cuando: al seleccionar un archivo se muestra “Preparando imagen…”, se reemplaza `input.files` con `DataTransfer`, se actualiza la vista previa, se bloquea el envío durante la preparación y un error limpia el input sin enviar el formulario.

- [x] **T4. Integrar el hook en `ProductForm` con límite de 1600 px.** RF-1, RF-3, RF-7, RF-8
  - Hecho cuando: `/admin/products/new` y `/admin/products/[id]/edit` aceptan HEIC del iPhone, muestran la vista previa preparada y el texto de ayuda para JPEG compatible.

- [x] **T5. Integrar el hook en `SiteImagesManager` con límite de 2000 px.** RF-1, RF-4, RF-7, RF-8
  - Hecho cuando: `/admin/site-images` acepta HEIC del iPhone en las tres claves, muestra la vista previa preparada y el texto de ayuda para JPEG compatible.

- [x] **T6. Ajustar la validación del servidor a 4 MB.** RF-5
  - Hecho cuando: `lib/admin/product-image.ts` usa 4 MiB, `lib/site-images.ts` hereda el límite, los mensajes dicen 4 MB y las pruebas afectadas están actualizadas.

- [x] **T7. Actualizar documentación y verificación final.** RF-7, RNF-3, RNF-5, RNF-6
  - Hecho cuando: `README.md`, `AGENTS.md` y `MEMORY.md` reflejan el flujo y la dependencia nueva; pasan `npm.cmd run lint`, `npm.cmd run build` y `npm.cmd test`; revisión visual 360/1280 sin overflow ni errores de consola en ambos formularios.
