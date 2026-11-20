# Spec 006 - HU-13 y HU-14: Carrito de compras

Estado: implementada y verificada (automática y manual en verde)

## Contexto y objetivo
Permitir al cliente agregar productos (con la variante de color elegida y cantidad) a un carrito, y revisar/gestionar su contenido con totales en pesos colombianos y verificación de disponibilidad actual, como paso previo al checkout. Cubre HU-13 y HU-14 del Sprint 3 (Tema 2, backlog v0.5).

**Dependencias:** Spec 001 (catálogo/datos), Spec 004 (detalle y selector de color) y Spec 005 (stock por color, visibilidad y operaciones atómicas de stock). El checkout, la creación/confirmación del pedido y el envío por WhatsApp se abordan en sprints posteriores (HU-15+), salvo las reglas de integración indicadas.

## Usuarios
- Visitante/cliente: agrega productos al carrito desde el detalle y consulta/gestiona el carrito.

## Historias de usuario
- HU-13. Como cliente, quiero agregar un producto con el color seleccionado al carrito para preparar mi compra.
- HU-14. Como cliente, quiero ver y gestionar mi carrito (revisar ítems, cantidades y totales) para confirmar lo que voy a pedir.

## Definiciones
- **Carrito:** conjunto de ítems que el cliente prepara para comprar, mantenido en memoria del navegador (no en el servidor). En este sprint se pierde al recargar o cerrar la página; la persistencia en el navegador se aborda en HU-15 (Sprint 4). El carrito no reserva stock.
- **Ítem del carrito (línea):** variante identificada por producto y color. Agregar el mismo producto en el mismo color suma la cantidad a la misma línea; otro color del mismo producto crea una línea nueva.
- **Datos almacenados en el carrito:** el navegador guarda únicamente el identificador de la variante (color) y la cantidad. Los nombres, precios, marcas, fotos y demás datos de presentación se leen siempre del servidor y nunca se toman del navegador.
- **Variante disponible:** color de un producto activo con stock mayor a 0.
- **Tope por stock:** la cantidad de un ítem no puede ser menor que 1 ni mayor que el stock actual disponible de su color.
- **Subtotal de línea:** precio unitario del ítem multiplicado por su cantidad.
- **Total:** suma de los subtotales de línea (en COP), sin costo de envío.
- **Contador del encabezado:** indicador numérico junto al acceso "Carrito" del encabezado que muestra la cantidad total de unidades del carrito (suma de cantidades de todas las líneas) y se actualiza al agregar o modificar ítems, sin recargar la página.
- **Revalidación de disponibilidad:** consulta al servidor del estado y stock actual de las variantes presentes en el carrito para obtener los datos de presentación y ajustar cantidades o retirar líneas según disponibilidad; no reserva stock.

## Requisitos funcionales

### HU-13: Agregar al carrito
- RF-01 (HU-13): EL SISTEMA permite en el detalle del producto seleccionar una cantidad entre 1 y el stock disponible del color seleccionado.
- RF-02 (HU-13): CUANDO el cliente elige un color con stock y una cantidad válida (1 hasta el stock disponible), EL SISTEMA habilita el botón «Agregar al carrito». SI el color seleccionado está agotado, ENTONCES EL SISTEMA mantiene el botón «Agregar al carrito» deshabilitado.
- RF-03 (HU-13): CUANDO el cliente pulsa «Agregar al carrito» con una variante disponible y cantidad válida, EL SISTEMA agrega la cantidad seleccionada al carrito para ese producto y color, sin recargar la página.
- RF-04 (HU-13): SI el producto y color a agregar ya existen como línea en el carrito, ENTONCES EL SISTEMA suma la cantidad agregada a la cantidad existente de esa línea. SI el producto se agrega con un color distinto, ENTONCES EL SISTEMA crea una línea nueva.
- RF-05 (HU-13): SI la cantidad resultante (existente más agregada) supera el stock disponible del color, ENTONCES EL SISTEMA no supera el stock, limita la cantidad al tope por stock y muestra un mensaje claro al cliente.
- RF-06 (HU-13): CUANDO un ítem se agrega o su cantidad se actualiza correctamente, EL SISTEMA actualiza el contador del encabezado y muestra un aviso de confirmación, sin recargar la página.
- RF-07 (HU-13): EL SISTEMA guarda en el carrito únicamente el identificador de la variante (color) y la cantidad; los nombres, precios y demás datos se obtienen del servidor y nunca se toman del navegador.
- RF-08 (HU-13): MIENTRAS el cliente navega por la tienda en la misma sesión de página, EL SISTEMA mantiene el contenido del carrito en memoria del navegador sin reservar stock; el contenido se pierde al recargar o cerrar la página.

### HU-14: Ver y gestionar el carrito
- RF-09 (HU-14): CUANDO el cliente accede a la página del carrito, EL SISTEMA consulta en una sola operación la información y disponibilidad/stock actual en el servidor de todas las variantes presentes en el carrito.
- RF-10 (HU-14): CUANDO el carrito tiene ítems, EL SISTEMA lista por cada línea la foto, marca, nombre, color, precio unitario en pesos colombianos, cantidad, subtotal de línea y la opción «Quitar».
- RF-11 (HU-14): SI al revalidar el stock de una variante bajó respecto a la cantidad en el carrito, ENTONCES EL SISTEMA ajusta la cantidad al stock disponible, recalcula los totales y muestra un aviso claro al cliente. SI el stock bajó a 0 o el producto se desactivó/no está disponible, ENTONCES EL SISTEMA quita esa línea del carrito, recalcula los totales y muestra un aviso claro al cliente.
- RF-12 (HU-14): CUANDO el cliente modifica la cantidad con los botones «−» y «+», EL SISTEMA permite valores entre 1 y el stock disponible de la variante y recalcula al instante el subtotal de la línea, el total y el contador del encabezado, sin recargar la página.
- RF-13 (HU-14): CUANDO el cliente pulsa «Quitar», EL SISTEMA elimina la línea del carrito y recalcula al instante el total y el contador del encabezado, sin recargar la página.
- RF-14 (HU-14): EL SISTEMA muestra el subtotal y el total (sin envío) en pesos colombianos, recalculados al instante ante cualquier cambio.
- RF-15 (HU-14): SI el carrito está vacío, ENTONCES EL SISTEMA muestra un mensaje de carrito vacío y un botón «Ver catálogo» que lleva al catálogo.
- RF-16 (HU-14): MIENTRAS la funcionalidad de checkout no esté disponible (prevista en HU-16, Sprint 4), EL SISTEMA muestra el botón «Continuar con el pedido» visible pero deshabilitado.

## Requisitos no funcionales
- RNF-01: La interfaz del detalle (selector de cantidad y agregar) y la página del carrito son utilizables desde 360 px y en escritorio, sin desbordes.
- RNF-02: El carrito no reserva stock; la disponibilidad se confirma de forma autoritativa al revalidar en el carrito, en el checkout y al crear el pedido en el servidor (sprints posteriores), recalculando precios y stock desde la base de datos.
- RNF-03: Los montos se presentan formateados en pesos colombianos (COP) de forma consistente con el resto de la tienda.
- RNF-04: Los datos persistidos en el navegador del carrito se limitan al identificador de variante (color) y la cantidad; la información de presentación se resuelve desde el servidor.

## Casos límite
- Color agotado en el detalle: botón «Agregar al carrito» deshabilitado y sin posibilidad de agregar esa variante.
- Agregar repetidamente el mismo producto y color: se suma la cantidad sin superar el stock; al alcanzar el tope se limita y se muestra mensaje claro.
- Intento de superar el stock (al agregar o al incrementar): la cantidad se restringe al máximo disponible con mensaje claro.
- Al abrir el carrito con stock reducido: la cantidad se ajusta al stock disponible y se muestra aviso.
- Al abrir el carrito con variante sin stock o producto desactivado/no disponible: la línea se quita y se muestra aviso.
- Carrito vacío: mensaje y botón «Ver catálogo».
- Pantalla estrecha (360 px): contenido y controles («−», «+», «Quitar») legibles y sin desbordes.

## Fuera de alcance
- Checkout, datos de envío, creación/confirmación de pedido y envío por WhatsApp (HU-15 a HU-18 y siguientes), salvo el botón «Continuar con el pedido» deshabilitado.
- Persistencia del carrito entre recargas/cierres (HU-15, Sprint 4).
- Reservas de stock, cupones, cuentas de cliente y pasarela de pagos.
- Cambios en reglas de negocio de pedidos/pagos fuera de lo necesario para consultar disponibilidad.

## Criterios de finalización
- Cumple los criterios de aceptación de HU-13 y HU-14 del backlog (incluidos en esta spec).
- Existen pruebas automáticas de la lógica de carrito: suma de cantidades, límite de stock y cálculo del total.
- Lint, compilación y pruebas en verde; funciona en celular (360 px) y escritorio; sin secretos expuestos.
- Documentación afectada (README, specs) actualizada; cambio verificado en entorno de pruebas (DoD).

## Dudas abiertas
- Ninguna para iniciar el plan. (Orden de líneas: se mantiene el orden de incorporación/agregado de cada línea; si se requiere otro orden, se ajustará en una iteración posterior.)
