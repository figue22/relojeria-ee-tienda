# Plan 020 — Imágenes de iPhone en el panel

## Archivos y responsabilidades
- `specs/020-imagenes-iphone-heic/spec.md`: requisitos aprobados de la spec.
- `lib/image-prep.ts`: funciones puras de dimensión, nombre de archivo y validación de tamaño; sin APIs del navegador. Cubre RF-3, RF-4, RF-5.
- `tests/image-prep.test.mjs`: pruebas `node --test` de las funciones puras. Cubre RF-3, RF-4, RF-5.
- `lib/client/prepare-image-file.ts`: preparación en navegador: detectar HEIC/HEIF, convertir a bitmap, redimensionar, codificar JPG/PNG y devolver un `File` listo. Cubre RF-1, RF-2, RF-3, RF-4, RF-5, RF-6, RF-8.
- `lib/client/usePreparedImageInput.ts`: hook cliente que reemplaza el archivo del `<input>` por el archivo preparado, expone vista previa, error y estado `preparing`. Cubre RF-1, RF-5, RF-6, RF-8.
- `app/admin/(panel)/products/_components/ProductForm.tsx`: usa el hook con límite de 1600 px y muestra ayuda iPhone. Cubre RF-1, RF-3, RF-7, RF-8.
- `app/admin/(panel)/site-images/_components/SiteImagesManager.tsx`: usa el hook con límite de 2000 px y muestra ayuda iPhone. Cubre RF-1, RF-4, RF-7, RF-8.
- `lib/admin/product-image.ts`: baja el máximo aceptado a 4 MB y ajusta el mensaje. `lib/site-images.ts` hereda el valor. Cubre RF-5.
- `tests/product-image.test.mjs`, `tests/site-images.test.mjs` y cualquier prueba con el texto de 5 MB: se actualizan al nuevo límite. Cubre RF-5.
- `package.json`, `package-lock.json`: agregan `heic-to` como dependencia cargada dinámicamente. Cubre RF-1 y RNF-2.
- `README.md`, `AGENTS.md`, `MEMORY.md`: documentan la dependencia nueva y el flujo de fotos iPhone. Cubre RNF-3, RNF-5, RNF-6.

## Funciones puras
- `isHeicCandidate(name, type)`: detecta HEIC/HEIF por MIME o extensión antes de cargar el decodificador. Cubre RF-1.
- `fitWithinMaxEdge(width, height, maxEdge)`: devuelve `{ width, height, changed }` manteniendo la proporción y sin agrandar.
- `preparedFileName(originalName, outputType)`: devuelve el nombre del archivo preparado con extensión `.jpg` o `.png`.
- `isPreparedImageTooLarge(size)`: compara contra 4 MiB.
- `imagePrepErrorMessage(reason)`: centraliza los mensajes en español de Colombia.

No se usa fecha actual en la lógica; no hay funciones puras dependientes de `hoy`.

## Algoritmo (pseudocódigo)
```text
prepareImageFile(file, maxEdge):
  si file es candidato HEIC/HEIF por MIME o extensión:
    importar heic-to solo en este punto
    bitmap = heicTo({ blob: file, type: "bitmap", options: { imageOrientation: "from-image" } })
    tipoSalida = "image/jpeg"
  si no:
    bitmap = createImageBitmap(file, { imageOrientation: "from-image" })
    tipoSalida = "image/png" si file.type == "image/png" sino "image/jpeg"

  objetivo = fitWithinMaxEdge(bitmap.width, bitmap.height, maxEdge)
  destino = canvas con objetivo.width x objetivo.height
  dibujar bitmap en destino
  liberar bitmap

  si el archivo original no es HEIC y objetivo.noCambio y file.size <= 4 MiB:
    devolver file original

  blob = canvas.toBlob(tipoSalida, calidad 0.82 si es JPEG)
  liberar canvas con 1x1 + clearRect
  si blob.size > 4 MiB: error RF-5
  devolver File(blob, preparedFileName(file.name, tipoSalida), tipoSalida)
```

```text
al seleccionar archivo en el input:
  capturar input
  preparando = true
  intentar prepared = prepareImageFile(file, maxEdge)
    reemplazar input.files con DataTransfer([prepared.file])
    mostrar preview con URL.createObjectURL(prepared.file)
    limpiar error
  capturar error
    limpiar input
    mostrar imagePrepErrorMessage(error)
  finalmente preparando = false
```

## Interfaz
- `prepareImageFile(file: File, options: { maxEdge: number }): Promise<{ file: File; convertedFromHeic: boolean; resized: boolean }>`.
- `ImagePrepError`: error con `reason: "heic-unsupported" | "too-large" | "decode-failed"`.
- `usePreparedImageInput({ maxEdge, initialUrl })`: devuelve `{ inputProps, previewUrl, error, preparing }`.
- El texto de ayuda incluye: “JPG, PNG, WebP o foto HEIC del iPhone; se convierte automáticamente. Máximo 4 MB. Si falla: Ajustes → Cámara → Formatos → Más compatible.”

## Decisiones justificadas
- **Conversión automática + ayuda manual**: el usuario aprobó ambas. La conversión evita depender de que el administrador recuerde cambiar el iPhone; la ayuda cubre navegadores sin soporte HEIC. Descartado: solo pedir JPEG compatible, porque deja errores frecuentes.
- **`heic-to` cargado con `import()` dinámico**: solo se descarga cuando aparece un HEIC. Descartado: importación estática, porque penaliza el bundle inicial del panel.
- **Salida JPG, salvo PNG con transparencia**: mantiene validez con la validación actual y no pierde transparencia en logos. Descartado: WebP universal, porque la codificación varía entre navegadores y no aporta beneficio frente a Cloudinary.
- **Redimensión por lado mayor**: conserva encuadre y proporción. Descartado: lienzo fijo cuadrado, porque recortaría la foto.
- **No re-codificar archivos pequeños**: evita pérdida innecesaria de calidad. Descartado: comprimir siempre, porque degrada fotos ya aptas.
- **No subir directo a Cloudinary con firmas**: queda fuera de alcance y obligaría a cambiar el flujo de validación/secretos. Descartado por riesgo y alcance.

## Estrategia de tests
- `tests/image-prep.test.mjs` valida RF-1, RF-3, RF-4 y RF-5: HEIC/HEIF por MIME o extensión; 4032×3024 → 1600×1200; 1000×800 sin cambio; 4032×3024 con maxEdge 2000 → 2000×1500; nombre HEIC → `.jpg`; PNG conserva `.png`; 4 MiB exacto pasa y 4 MiB + 1 falla.
- Actualizar pruebas existentes que esperan “5 MB” al nuevo mensaje de 4 MB.
- La conversión HEIC real se valida manualmente en navegador con una foto iPhone; `node --test` no provee canvas ni `createImageBitmap`.
- Comandos: `npm.cmd test`, `npm.cmd run lint`, `npm.cmd run build`.
- Verificación visual 360 px y 1280 px en `/admin/products/new` y `/admin/site-images`, sin overflow ni errores de consola.

## Cobertura RF
- RF-1: `lib/client/prepare-image-file.ts`, dependencia `heic-to`.
- RF-2 y RF-3: `lib/image-prep.ts` + `lib/client/prepare-image-file.ts`.
- RF-4: constantes por formulario y funciones puras.
- RF-5: `lib/image-prep.ts`, `lib/admin/product-image.ts` y mensajes de UI.
- RF-6: `ImagePrepError` y hook.
- RF-7: textos en ambos formularios.
- RF-8: hook y vista previa.
- RNF-1 a RNF-6: preparación previa al submit, importación diferida, secretos servidor, proporción/orientación, español y límite 4 MiB.
