# Spec 004 — HU-05: Detalle de producto con colores

Estado: borrador

## Contexto y objetivo
Permitir al cliente consultar la información detallada de un producto y conocer la disponibilidad por color antes de agregarlo al carrito, desde una vista accesible en celular y escritorio. Cubre HU-05 del Sprint 2 (backlog v0.5).

**Dependencia:** requiere catálogo público y datos de productos/colores en base de datos (Spec 001).

## Usuarios
- Visitante/cliente: consulta el detalle y la disponibilidad por color de un producto.

## Historias de usuario
- HU-05. Como cliente, quiero ver el detalle de un producto con sus colores para elegir una variante disponible.

## Definiciones
- **Producto activo:** producto visible para los clientes; los inactivos no se muestran.
- **Color disponible:** variante/color del producto con stock mayor a cero.
- **Color agotado:** variante/color del producto con stock igual a cero.

## Requisitos funcionales
- RF-01 (HU-05): CUANDO el visitante selecciona una tarjeta del catálogo, EL SISTEMA muestra la página de detalle del producto con imagen, marca, nombre, precio formateado en pesos colombianos, descripción y garantía (contenido definido por la respuesta del cliente a la pregunta 11 de la Planeación del Sprint 0 v0.5).
- RF-02 (HU-05): EL SISTEMA muestra en el detalle un selector con todos los colores del producto; por defecto queda seleccionado el primer color con stock, y cada color indica si está disponible o agotado.
- RF-03 (HU-05): EL SISTEMA presenta los colores agotados como deshabilitados para su selección.
- RF-04 (HU-05): SI todos los colores del producto están agotados, ENTONCES EL SISTEMA indica que el producto está «Agotado».
- RF-05 (HU-05): MIENTRAS la funcionalidad de agregar al carrito no esté disponible (prevista en HU-13), EL SISTEMA muestra el botón «Agregar al carrito» visible pero deshabilitado.
- RF-06 (HU-05): SI el producto solicitado no existe o no está activo, ENTONCES EL SISTEMA muestra una página de «no encontrado».
- RF-07 (HU-05): MIENTRAS el ancho de pantalla sea de 360 px o mayor, EL SISTEMA presenta la página de detalle sin desbordes y de forma usable en celular y escritorio, con imágenes optimizadas.

## Requisitos no funcionales
- RNF-01: Las imágenes del detalle se entregan optimizadas para carga en web móvil.
- RNF-02: El alcance se limita a HU-05; no se implementa la funcionalidad del carrito ni la compra.

## Casos límite
- Producto con varios colores y stock mixto: se selecciona por defecto el primero con stock y los agotados aparecen deshabilitados.
- Producto con todos los colores agotados: muestra estado «Agotado».
- Producto inexistente o inactivo: muestra página de «no encontrado».
- Pantalla estrecha (360 px): contenido legible y sin desbordes.

## Fuera de alcance
- Agregar al carrito y lógica de compra (HU-13+).
- Gestión de productos/colores desde panel de administración (HU-08, HU-09, HU-10, HU-31).
- Búsqueda y filtros del catálogo (HU-06).

## Criterios de finalización
- Cumple los criterios de aceptación de HU-05 del Sprint 2.
- Existe una prueba automática para un producto con colores y otra para un producto inactivo/no disponible según criterio definido.
- Lint, verificación de tipos, compilación y pruebas en verde; funciona en celular (360 px) y escritorio; imágenes optimizadas.
- Documentación afectada actualizada y cambio verificado en entorno de pruebas (DoD).

## Dudas abiertas
- [NECESITA ACLARACIÓN] Proveer el texto literal de la garantía (respuesta del cliente a la pregunta 11 de la Planeación Sprint 0 v0.5) para incorporarlo de forma verificable a la spec e implementación. Fuente definida; contenido textual pendiente por no estar disponible en formato legible en el repositorio.
