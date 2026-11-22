# Spec 008 - HU-16, HU-17 y HU-18: Checkout, entrega y confirmación de pedido

Estado: aprobada

## Contexto y objetivo
Permitir que el cliente con productos en el carrito continúe al checkout, registre sus datos y forma de entrega, y confirme el pedido para que quede guardado de forma íntegra y se genere el mensaje de WhatsApp al negocio. Cubre HU-16, HU-17 y HU-18 del Sprint 4 (Tema 2, backlog v0.5).

**Dependencias:** Spec 006 y 007 (carrito, revalidación y persistencia/sincronización, `clearCart`), Spec 001/004/005 (catálogo, detalle y stock por color activo). HU-29 proveerá el contenido/enlace definitivo de tratamiento de datos personales; HU-20 completará la página de confirmación.

## Usuarios
- Visitante/cliente: completa sus datos, elige entrega y confirma el pedido.
- Administrador/negocio (indirecto): recibe el pedido guardado y el mensaje de WhatsApp para coordinar el pago.

## Historias de usuario
- HU-16. Como cliente, quiero diligenciar mis datos de contacto y envío en un checkout claro para confirmar mi pedido.
- HU-17. Como cliente, quiero elegir la forma de entrega y ver su costo para conocer el total de mi pedido.
- HU-18. Como cliente, quiero confirmar mi pedido para que se guarde correctamente y se envíe el resumen al negocio por WhatsApp.

## Definiciones
- **Checkout:** formulario previo a la confirmación donde el cliente ingresa datos de contacto, observaciones, aceptación de tratamiento de datos y datos de entrega.
- **Formas de entrega:**
  - *Recoger en el local:* sin costo de envío y sin dirección del cliente. La dirección del local es provisional (pendiente de definición final, pregunta 13 del Sprint 0).
  - *Domicilio propio:* disponible solo para Chinchiná (sin costo), Manizales ($6.000 COP) o Villamaría ($5.000 COP), con dirección obligatoria.
  - *Otra ciudad (Interrapidísimo):* requiere ciudad, departamento y dirección; el costo de envío queda **por confirmar con el negocio por WhatsApp** (no se fija un monto en el checkout) y el total se presenta como “+ envío por confirmar”.
- **Costo de envío confirmado:** $0 COP (recoger en local y domicilio en Chinchiná), $6.000 COP (Manizales), $5.000 COP (Villamaría). Para Interrapidísimo el costo no está confirmado al crear el pedido.
- **Guardado exitoso del pedido:** el pedido y sus ítems quedaron registrados en el servidor con la validación y transacción completadas.
- **Confirmación provisional del pedido:** página mostrada tras el guardado exitoso con el número de pedido y botón para enviar/reintentar el mensaje por WhatsApp (HU-20 la completará en Sprint 5).

## Requisitos funcionales

### HU-16 - Datos del cliente y acceso al checkout
- RF-01 (HU-16): CUANDO el cliente pulsa "Continuar con el pedido" desde un carrito con al menos un ítem, EL SISTEMA lo lleva al checkout. SI el carrito está vacío, ENTONCES EL SISTEMA redirige al carrito.
- RF-02 (HU-16): EL SISTEMA solicita en el checkout: nombre completo (obligatorio), teléfono (obligatorio), correo electrónico (opcional), observaciones (opcional, máximo 300 caracteres), casilla de aceptación de tratamiento de datos personales (obligatoria) y los datos de entrega definidos en HU-17.
- RF-03 (HU-16): EL SISTEMA vincula la casilla de aceptación de tratamiento de datos a la política/contenido de tratamiento de datos personales (HU-29) mediante un enlace con el texto "Política de tratamiento de datos personales" que dirige provisionalmente a `/legales` (contenido definitivo y ruta final se ajustarán en HU-29, Sprint 6) y, al confirmar el pedido, registra la fecha y hora de dicha aceptación.
- RF-04 (HU-16): EL SISTEMA valida que el teléfono sea un número celular colombiano de 10 dígitos que inicia por 3, admitiendo ingreso con o sin espacios.
- RF-05 (HU-16): SI el cliente diligencia el correo electrónico, ENTONCES EL SISTEMA valida que tenga un formato válido.
- RF-06 (HU-16): SI un campo obligatorio falta, tiene formato inválido o las observaciones superan 300 caracteres, ENTONCES EL SISTEMA muestra un error asociado a cada campo afectado, conserva los datos ya ingresados y no confirma el pedido.
- RF-07 (HU-16): EL SISTEMA presenta el checkout de forma usable en dispositivos móviles (desde 360 px) y escritorio, utilizando tipos de teclado adecuados para teléfono y correo.
- RF-08 (HU-16): EL SISTEMA repite en el servidor las validaciones de datos del cliente y aceptación de tratamiento de datos, y no registra datos personales del cliente en registros (logs) del sistema.

### HU-17 - Forma de entrega y costos
- RF-09 (HU-17): EL SISTEMA permite seleccionar una única forma de entrega entre: recoger en el local, domicilio propio (Chinchiná, Manizales o Villamaría) u otra ciudad con Interrapidísimo.
- RF-10 (HU-17): CUANDO la forma de entrega es recoger en el local, EL SISTEMA no solicita dirección del cliente, no cobra costo de envío y muestra en el resumen que el envío no tiene costo.
- RF-11 (HU-17): CUANDO la forma de entrega es domicilio propio, EL SISTEMA permite elegir únicamente Chinchiná, Manizales o Villamaría, exige dirección de entrega y aplica el costo correspondiente: Chinchiná $0 COP, Manizales $6.000 COP, Villamaría $5.000 COP.
- RF-12 (HU-17): CUANDO la forma de entrega es otra ciudad (Interrapidísimo), EL SISTEMA exige ciudad, departamento y dirección, indica que el costo de envío será confirmado con el negocio por WhatsApp y presenta el total como subtotal de productos “+ envío por confirmar”.
- RF-13 (HU-17): CUANDO el cliente cambia la forma de entrega, ciudad o datos que afectan el costo, EL SISTEMA actualiza el resumen (costo de envío y total o indicación “+ envío por confirmar”) de forma inmediata y limpia los campos que no aplican a la opción seleccionada.
- RF-14 (HU-17): EL SISTEMA obtiene las tarifas y reglas de entrega desde un único lugar de configuración.
- RF-15 (HU-17): EL SISTEMA recalcula en el servidor el costo de envío según la opción y ciudad válidas; SI la opción de entrega o la ciudad de domicilio no es válida, ENTONCES EL SISTEMA rechaza la confirmación.

### HU-18 - Confirmación, creación del pedido y WhatsApp
- RF-16 (HU-18): CUANDO el cliente confirma el pedido con un formulario válido y carrito no vacío, EL SISTEMA deshabilita la acción de confirmación y muestra el estado "Guardando…" mientras procesa, evitando la creación de pedidos duplicados por la misma acción.
- RF-17 (HU-18): EL SISTEMA revalida en el servidor, antes de crear el pedido, que el carrito no esté vacío, que cada producto/variante siga activo y con stock suficiente por color, y recalcula precios unitarios, subtotales, costo de envío aplicable y total desde la base de datos, ignorando valores enviados por el navegador.
- RF-18 (HU-18): SI la revalidación del servidor detecta cambios (productos no disponibles, stock insuficiente, variaciones de precio o datos de entrega inválidos), ENTONCES EL SISTEMA no guarda ningún pedido, informa claramente los cambios detectados y deja el carrito en un estado que permita reintentar (ajustado según la disponibilidad vigente).
- RF-19 (HU-18): CUANDO la revalidación es exitosa, EL SISTEMA crea en una única transacción el pedido en estado "pendiente de pago" con vencimiento de pago de 3 horas, sus ítems con el precio unitario del momento, el descuento de stock por color (sin permitir valores negativos, incluso ante intentos simultáneos) y los datos del cliente, entrega, costo de envío (o su condición de no confirmado), total, y fecha/hora de aceptación de tratamiento de datos.
- RF-20 (HU-18): SI el guardado del pedido es exitoso, ENTONCES EL SISTEMA vacía el carrito (contenido y persistencia). SI el guardado falla, ENTONCES EL SISTEMA conserva el carrito sin modificaciones por ese intento.
- RF-21 (HU-18): TRAS el guardado exitoso del pedido, EL SISTEMA abre WhatsApp en la misma pestaña con un mensaje dirigido al número configurado por variable de entorno que incluye: número de pedido, líneas (producto, color, cantidad, precio), información de envío y total/datos del cliente, indicando "por confirmar" cuando aplique a Interrapidísimo o "recoger en el local" según corresponda; si el mensaje excede un tamaño práctico, incluye un resumen esencial del pedido.
- RF-22 (HU-18): EL SISTEMA considera el pedido creado aunque el mensaje de WhatsApp no llegue a enviarse o abrirse completamente, y no solicita ni registra datos de pago.
- RF-23 (HU-18): TRAS el guardado exitoso, EL SISTEMA muestra una confirmación provisional con el número de pedido y un botón para enviar/reintentar el mensaje por WhatsApp.

## Requisitos no funcionales
- RNF-01: La interfaz de checkout y confirmación es usable desde 360 px y en escritorio, con mensajes de error claros y sin pérdida de datos ingresados ante errores de validación.
- RNF-02: La creación del pedido es atómica: o se persisten pedido, ítems y descuento de stock de forma consistente, o no se persiste ningún cambio.
- RNF-03: Los precios, totales, stock y reglas/costos de entrega se determinan de forma autoritativa en el servidor; el cliente no puede forzar valores distintos a los calculados.
- RNF-04: No se registran datos personales del cliente ni secretos en logs; el número de WhatsApp se obtiene de configuración de entorno.
- RNF-05: La lógica crítica (validaciones de teléfono/correo/obligatorios, cálculo de costos y rechazos de entrega, construcción del mensaje, transacción atómica y concurrencia de stock, recálculo de totales desde servidor) cuenta con pruebas automatizadas según los criterios de HU-16/17/18 y DoD del sprint.

## Casos límite
- Carrito vacío al entrar o confirmar el checkout: redirección al carrito y no se crea pedido.
- Teléfono con espacios o formato inválido (no 10 dígitos iniciando en 3); correo con formato inválido cuando se diligencia: errores por campo sin perder datos.
- Observaciones con más de 300 caracteres: error por campo.
- Cambio de opción de entrega: se limpian campos no aplicables y se actualiza costo/total al instante (p. ej. de domicilio a recoger en local, o a Interrapidísimo con total “+ envío por confirmar”).
- Producto desactivado, sin stock suficiente o precio cambiado al confirmar: no se guarda pedido, se informan cambios y el carrito se ajusta para reintentar.
- Dos clientes intentan comprar la última unidad del mismo color simultáneamente: solo una confirmación exitosa descuenta stock; la otra no genera pedido ni deja stock negativo.
- Falla al guardar el pedido: carrito conservado y sin pedido creado. Pedido guardado pero WhatsApp no se abre/envía: pedido existente y confirmación provisional con botón de reintento.

## Fuera de alcance
- Pasarela de pagos, verificación automática de pagos, cuentas/historial de clientes, cupones, facturación electrónica y mensajes automáticos por API de WhatsApp Business.
- Página de confirmación completa y reenvío avanzado (HU-20, Sprint 5), más allá de la confirmación provisional requerida.
- Envío de correos de respaldo (HU-24, Sprint 6).
- Contenido legal definitivo y publicación final de la política de tratamiento de datos (HU-29, Sprint 6); dirección definitiva del local (pregunta 13 pendiente).
- Búsqueda y filtros del catálogo (HU-06, Tema 3).
- Cálculo/contratación real de tarifa Interrapidísimo; el costo de esa opción permanece “por confirmar con el negocio”.

## Criterios de finalización
- Cumple los criterios de aceptación de HU-16, HU-17 y HU-18.
- Existen pruebas automatizadas de: validación de teléfono/correo/obligatorios; costos y rechazos de entrega; transacción atómica y pedidos simultáneos sobre la última unidad; recálculo de total ignorando valores del navegador; y construcción del mensaje de WhatsApp.
- Lint, compilación y pruebas en verde; funciona en celular (360 px) y escritorio; sin secretos ni datos personales en logs.
- Documentación afectada (README, specs) actualizada; cambio verificado en entorno de pruebas (DoD).

## Dudas abiertas
- Ninguna. (Resuelta: la casilla de tratamiento de datos enlaza provisionalmente a `/legales` con el texto "Política de tratamiento de datos personales" hasta que HU-29 publique contenido/ruta definitivos en Sprint 6.)
