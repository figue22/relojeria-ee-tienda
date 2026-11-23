# Spec 009 - HU-06: Búsqueda y filtros del catálogo

Estado: implementada y verificada manualmente

## Contexto y objetivo
Permitir que el cliente encuentre rápidamente productos en el catálogo público mediante búsqueda por nombre y filtros por marca y color. Cubre HU-06 del Sprint 4 (Tema 1 parcial, backlog v0.5). Se apoya en el catálogo público existente (HU-04), el detalle de producto con colores (HU-05) y la visibilidad/stock por color (HU-10/HU-12/HU-31).

**Dependencias:** Spec 001 (catálogo, paginación “Ver más”, solo productos activos), Spec 004/005 (colores/variantes y stock por color en modelo y admin).

## Usuarios
- Visitante/cliente: busca y filtra productos activos sin autenticación.

## Historias de usuario
- HU-06. Como cliente, quiero buscar y filtrar por marca y color para encontrar rápido lo que necesito.

## Definiciones
- **Búsqueda por texto:** texto ingresado por el cliente que se compara contra el nombre del producto activo y el nombre de su marca.
- **Filtro por marca:** selección de una marca para limitar el catálogo a productos activos de esa marca.
- **Filtro por color:** selección de un nombre de color disponible entre productos activos; coincide si el producto tiene al menos una variante/color con ese nombre.
- **Resultado vacío:** combinación de búsqueda/filtros que no produce productos activos coincidentes.

## Requisitos funcionales
- RF-01 (HU-06): EL SISTEMA muestra en el catálogo público controles para buscar por texto y filtrar por marca y por color.
- RF-02 (HU-06): CUANDO el cliente ingresa un texto de búsqueda, EL SISTEMA muestra únicamente productos activos cuyo nombre de producto o nombre de marca coincida parcialmente con el texto buscado, sin distinguir mayúsculas/minúsculas.
- RF-03 (HU-06): CUANDO el cliente selecciona una marca, EL SISTEMA muestra únicamente productos activos pertenecientes a la marca seleccionada.
- RF-04 (HU-06): CUANDO el cliente selecciona un color, EL SISTEMA muestra únicamente productos activos que tengan al menos una variante/color cuyo nombre coincida con el color seleccionado.
- RF-05 (HU-06): CUANDO el cliente aplica búsqueda y/o filtros combinados, EL SISTEMA muestra únicamente productos activos que cumplan todos los criterios aplicados.
- RF-06 (HU-06): CUANDO cambian la búsqueda o los filtros, EL SISTEMA reinicia la paginación progresiva del catálogo y el botón “Ver más” carga solo productos que cumplan los criterios vigentes, sin duplicados.
- RF-07 (HU-06): CUANDO el cliente limpia la búsqueda o quita un filtro, EL SISTEMA actualiza el catálogo para reflejar los criterios restantes; si no queda ningún criterio, muestra el catálogo activo normal.
- RF-08 (HU-06): SI no existen productos activos que coincidan con la búsqueda/filtros, ENTONCES EL SISTEMA muestra un mensaje claro de “sin resultados” y mantiene visibles los controles para ajustar o limpiar criterios.
- RF-09 (HU-06): EL SISTEMA obtiene los resultados desde la base de datos considerando solo productos activos; no incluye productos inactivos aunque coincidan con la búsqueda/filtros.
- RF-10 (HU-06): EL SISTEMA mantiene el formato del catálogo (imagen, nombre, marca, precio COP y estado agotado cuando aplique) en los resultados de búsqueda/filtros.
- RF-11 (HU-06): EL SISTEMA presenta las opciones de filtro de marca y color a partir de datos existentes de productos activos; las opciones de color corresponden a nombres de color distintos disponibles, ordenados alfabéticamente.

## Requisitos no funcionales
- RNF-01: La búsqueda y filtros son usables desde 360 px y en escritorio, sin desbordes ni pérdida de acceso a controles.
- RNF-02: Los criterios de búsqueda/filtro se aplican de forma autoritativa en el servidor/consulta de datos; la UI no muestra productos inactivos por manipulación del cliente.
- RNF-03: La implementación no degrada la paginación progresiva existente (“Ver más”) ni los flujos de carrito/detalle.
- RNF-04: No se registran datos personales en logs; los parámetros de búsqueda se tratan como entrada de usuario y se validan/normalizan.

## Casos límite
- Búsqueda sin coincidencias: muestra mensaje claro y conserva controles.
- Búsqueda vacía o solo espacios: se trata como ausencia de criterio de texto.
- Combinación de marca + color + texto sin resultados: mensaje claro.
- Producto activo con varios colores: coincide por filtro de color si posee el color seleccionado; no expone variantes inactivas fuera del modelo actual.
- Producto inactivo: nunca aparece en resultados.
- “Ver más” con filtros activos: solo carga siguientes productos que cumplen los mismos criterios.

## Fuera de alcance
- Filtros por precio, rango, disponibilidad avanzada, ordenamiento, autocompletado o búsqueda por descripción/marca en texto libre salvo decisión posterior.
- Panel/admin de búsqueda o analítica.
- Búsqueda semántica, IA o indexación externa.
- Cambios en checkout, carrito, pedidos o pagos.

## Criterios de finalización
- Cumple HU-06 y RF-03 del Documento de Proyecto v0.5.
- Búsqueda por texto (nombre de producto o marca) y filtros por marca y color funcionan individualmente y combinados sobre productos activos.
- “Ver más”, mensaje de vacío/sin resultados y layout 360 px/escritorio funcionan con criterios aplicados.
- Lint, compilación y pruebas relevantes en verde.
- README/specs/MEMORY actualizados y cambio verificado en entorno de pruebas.

## Dudas abiertas
- Ninguna (decisiones confirmadas: filtro de color por nombres existentes en productos activos ordenados alfabéticamente; coincide si el producto tiene cualquiera de sus colores; búsqueda parcial case-insensitive por nombre de producto o marca).
