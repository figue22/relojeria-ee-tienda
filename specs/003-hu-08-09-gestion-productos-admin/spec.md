# Spec 003 — HU-08 y HU-09: Gestión de productos en el panel de administración

Estado: implementada

## Contexto y objetivo
Permitir al administrador publicar nuevos productos y editar los existentes desde el panel, para mantener actualizado el catálogo de la tienda. Cubre HU-08 (crear producto) y HU-09 (editar producto) del Sprint 2 (backlog v0.5).

**Dependencia:** requiere Spec 002 (HU-07, acceso de administrador) implementada y aprobada.

## Usuarios
- Administrador del negocio: crea, consulta y edita productos.
- Visitante/cliente: visualiza en la tienda los productos activos y los cambios publicados.

## Historias de usuario
- HU-08. Como administrador, quiero crear un producto para publicarlo en el catálogo.
- HU-09. Como administrador, quiero editar un producto para mantener actualizada su información.

## Definiciones
- **Producto activo:** producto visible en el catálogo público.
- **Servicio de almacenamiento de imágenes:** servicio externo donde se almacenan las imágenes de productos; la base de datos guarda solo la URL resultante.

## Requisitos funcionales
- RF-01 (HU-08): MIENTRAS el administrador tenga una sesión válida, EL SISTEMA permite acceder a un formulario para crear un producto con nombre, descripción, precio en pesos colombianos (entero mayor a cero), marca seleccionada de una lista e imagen.
- RF-02 (HU-08): CUANDO el administrador envía el formulario de creación, EL SISTEMA valida todos los datos en el servidor y, SI hay errores, ENTONCES muestra mensajes claros sin guardar el producto.
- RF-03 (HU-08): CUANDO el administrador selecciona una imagen para un producto, EL SISTEMA acepta únicamente archivos JPG, PNG o WebP de hasta 5 MB y muestra una vista previa antes de guardar.
- RF-04 (HU-08): SI se intenta enviar una imagen con formato o tamaño no permitido, ENTONCES EL SISTEMA rechaza el archivo en el servidor con un mensaje claro.
- RF-05 (HU-08): CUANDO el administrador guarda un producto válido, EL SISTEMA sube la imagen al servicio de almacenamiento de imágenes, guarda únicamente la URL de la imagen en la base de datos, marca el producto como activo y muestra un mensaje de éxito.
- RF-06 (HU-08): CUANDO se crea un producto activo, EL SISTEMA lo muestra en el catálogo público.
- RF-07 (HU-09): MIENTRAS el administrador tenga una sesión válida, EL SISTEMA muestra una lista de productos del panel con foto, nombre, marca, precio y estado, con búsqueda y paginación.
- RF-08 (HU-09): CUANDO el administrador abre la edición de un producto, EL SISTEMA presenta el formulario con los datos actuales del producto.
- RF-09 (HU-09): SI el administrador guarda la edición sin subir una nueva imagen, ENTONCES EL SISTEMA conserva la imagen anterior.
- RF-10 (HU-09): CUANDO el administrador guarda cambios válidos en un producto, EL SISTEMA refleja los cambios en la tienda de inmediato.
- RF-11 (HU-09): CUANDO se modifica el precio de un producto, EL SISTEMA no altera el precio unitario de los ítems de pedidos ya creados.

## Requisitos no funcionales
- RNF-01: Toda entrada de datos y archivo se valida en el servidor; los secretos del servicio de imágenes se gestionan fuera del repositorio.
- RNF-02: La interfaz del panel y los formularios son utilizables en celular (desde 360 px) y en escritorio.

## Casos límite
- Precio no entero, cero o negativo: rechazado con mensaje claro.
- Imagen ausente, con formato no permitido o mayor a 5 MB: rechazada con mensaje claro.
- Edición sin cambiar la imagen: se conserva la imagen anterior.
- Búsqueda sin resultados o listado vacío: se muestra un estado claro.
- Intento de editar un producto inexistente: se informa que no se encontró.

## Fuera de alcance
- Desactivar/eliminar productos desde la interfaz (HU-12), gestión CRUD de marcas (HU-11) y gestión de colores/stock por variante en los formularios de crear/editar producto (diferido a HU-10/HU-31, Sprint 3).
- Detalle público del producto con selector de color (HU-05), carrito, checkout y pedidos.
- Registro de pedidos nuevos en este sprint (la verificación de RF-11 se apoya en datos/pruebas controladas).

## Criterios de finalización
- Cumple los criterios de aceptación de HU-08 y HU-09 del Sprint 2.
- Existen pruebas automáticas de las validaciones y del rechazo de archivos no permitidos (HU-08) y una prueba que verifica que cambiar el precio no altera el precio de pedidos ya creados (HU-09).
- Lint, verificación de tipos, compilación y pruebas en verde; funciona en celular (360 px) y escritorio; sin secretos expuestos.
- Documentación afectada actualizada y cambio verificado en entorno de pruebas (DoD).

## Dudas abiertas
- Ninguna. La gestión de colores/stock por variante en crear/editar se difiere a HU-10/HU-31 (Sprint 3), según fuera de alcance.
