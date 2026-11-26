# Spec 020 — Imágenes de iPhone en el panel

Estado: implementada, verificada localmente y mergeada en `main` vía PR #54 (CI en verde)

## Contexto y objetivo
El administrador toma las fotos de los productos con un iPhone. De forma predeterminada, el iPhone puede guardarlas en HEIC/HEIF, formato que hoy no es aceptado por el panel. Además, las fotos originales suelen superar el tamaño que conviene enviar al servidor. El objetivo es que el administrador pueda seleccionar esas fotos directamente y publicarlas sin prepararlas manualmente, conservando la composición y reduciendo el peso.

## Usuarios
- Administrador de la tienda que carga o reemplaza fotos de productos.
- Administrador de la tienda que carga o reemplaza las tres imágenes configurables del sitio.

## Historias de usuario
- HU-1. Como administrador, quiero seleccionar una foto HEIC tomada con mi iPhone y que se convierta automáticamente antes de subirla para no tener que transformarla a mano.
- HU-2. Como administrador, quiero que las fotos grandes se redimensionen conservando su proporción para que no se recorte ni se deformatione la referencia.
- HU-3. Como administrador, quiero ver una instrucción breve para configurar el iPhone en formato JPEG compatible cuando la conversión automática no esté disponible.
- HU-4. Como administrador, quiero recibir un mensaje claro si la imagen no se puede preparar para subir, para saber qué debo corregir.

## Definiciones
- **HEIC/HEIF:** formato de imagen que el iPhone puede usar por defecto y que no es JPG, PNG ni WebP.
- **JPEG compatible:** imagen JPG que puede seleccionarse desde el iPhone al configurar Cámara → Formatos → Más compatible.
- **Redimensionar conservando proporción:** reducir el lado mayor de la imagen sin cambiar la relación entre ancho y alto.
- **Imagen preparada:** archivo resultante que ya puede enviarse al servidor y cumple el tamaño máximo permitido.

## Requisitos funcionales
- RF-1: CUANDO el administrador selecciona una imagen HEIC/HEIF, EL SISTEMA la convierte a una imagen compatible antes de validarla y enviarla al servidor.
- RF-2: CUANDO el administrador selecciona una imagen JPG, PNG o WebP, EL SISTEMA la envía sin re-codificar si ya cumple los límites de tamaño y dimensión.
- RF-3: CUANDO una imagen seleccionada supera el lado mayor permitido, EL SISTEMA la redimensiona conservando la proporción antes de enviarla.
- RF-4: EL SISTEMA usa un lado mayor máximo de 1600 píxeles para fotos de producto y de 2000 píxeles para imágenes del sitio.
- RF-5: SI la imagen preparada supera 4 MB, ENTONCES EL SISTEMA muestra un error claro y no envía el formulario.
- RF-6: SI la conversión de HEIC/HEIF falla, ENTONCES EL SISTEMA muestra un error claro, conserva el formulario y no envía una imagen inválida.
- RF-7: EL SISTEMA muestra en los formularios de producto y de imágenes del sitio una ayuda breve para configurar el iPhone en JPEG compatible.
- RF-8: CUANDO el administrador selecciona una nueva imagen, EL SISTEMA muestra una vista previa de la imagen preparada que se enviará.

## Requisitos no funcionales
- RNF-1: La preparación de la imagen ocurre antes de enviar el formulario al servidor.
- RNF-2: La conversión de HEIC/HEIF se carga solo cuando se selecciona un archivo de ese tipo.
- RNF-3: No se exponen credenciales de almacenamiento de imágenes en el navegador.
- RNF-4: La redimensión conserva la relación de aspecto y la orientación de la foto original.
- RNF-5: Los mensajes de ayuda y error están en español de Colombia.
- RNF-6: El tamaño máximo preparado debe ser compatible con el límite de carga del servidor y del proveedor de despliegue.

## Casos límite
- El archivo tiene extensión HEIC pero el navegador informa otro tipo MIME.
- La conversión de HEIC no está disponible en el navegador del administrador.
- La foto ya es pequeña y no requiere redimensión.
- La imagen es PNG con transparencia y debe conservarse sin convertirla a JPG.
- La foto contiene varios cuadros; se usa el primero.
- El navegador no puede leer el archivo seleccionado; se muestra el error de RF-6 sin enviar el formulario.

## Fuera de alcance
- Cambiar la plataforma de despliegue o las decisiones de HU-28.
- Subir imágenes directamente desde el navegador al almacenamiento con firmas.
- Migrar o convertir imágenes que ya estén guardadas.
- Cambiar las reglas de validación del catálogo, stock o pedidos.

## Criterios de finalización
- La spec, el plan y las tareas están aprobados antes de tocar código.
- Existen pruebas automatizadas para la lógica de preparación de imágenes que pueda probarse sin navegador.
- La compilación y la suite completa de pruebas pasan.
- El panel de producto y el panel de imágenes del sitio muestran la ayuda para iPhone.
- La documentación afectada queda actualizada.

## Dudas abiertas
- Ninguna.
