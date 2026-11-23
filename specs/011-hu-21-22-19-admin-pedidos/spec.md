# Spec 011 - HU-21, HU-22 y HU-19: Gestión de pedidos en admin

Estado: aprobada

## Contexto y objetivo
Implementar la gestión operativa de pedidos en el panel de administración: lista, detalle, avance/cancelación de estados y verificación manual de pago. Cubre HU-21, HU-22 y HU-19 del Sprint 5 (Tema B, backlog v0.5).

**Dependencias:** Spec 008 (creación de pedido, `paymentExpiresAt`, `shippingCostConfirmed`, stock por color, `Order`/`OrderItem` con `unitPrice` histórico). Spec 010 (campos de auditoría/fechas de estado ya presentes en `Order`: `paidAt`, `paidByAdminId`, `inPreparationAt`, `shippedAt`, `deliveredAt`, `canceledAt`). Spec 002 (sesión admin/Auth.js).

## Usuarios
- Administrador autenticado: consulta, filtra, revisa y gestiona pedidos.

## Historias de usuario
- HU-21. Como administrador, quiero ver la lista de pedidos con estado y fecha para gestionarlos.
- HU-22. Como administrador, quiero ver el detalle de un pedido y cambiar su estado, para hacer seguimiento.
- HU-19. Como administrador, quiero marcar un pedido como pagado cuando verifique el pago.

## Definiciones
- **Pedido vencido:** pedido en `PENDING_PAYMENT` cuya `paymentExpiresAt` ya pasó; se muestra como vencido, pero no se cancela automáticamente en esta spec.
- **Envío por confirmar:** `shippingCostConfirmed=false` (Interrapidísimo); el total se muestra como "+ envío por confirmar" hasta que el admin confirme el costo.
- **Transición válida:** cambio de estado en orden estricto `PENDING_PAYMENT -> PAID -> IN_PREPARATION -> SHIPPED -> DELIVERED`; cancelación solo desde `PENDING_PAYMENT`.

## Requisitos funcionales

### HU-21 - Lista de pedidos
- RF-01 (HU-21): EL SISTEMA exige sesión de administrador verificada en servidor para listar pedidos.
- RF-02 (HU-21): EL SISTEMA muestra por pedido: número, cliente, fecha, forma de entrega, total y estado. SI `shippingCostConfirmed=false`, ENTONCES muestra el total como "+ envío por confirmar".
- RF-03 (HU-21): CUANDO un pedido está en `PENDING_PAYMENT`, EL SISTEMA muestra tiempo restante ("Vence en 2 h 10 min"). SI pasaron 3 horas, ENTONCES muestra "Vencido" y lo resalta visualmente.
- RF-04 (HU-21): EL SISTEMA ordena pedidos del más reciente al más antiguo y pagina de 20 en 20.
- RF-05 (HU-21): EL SISTEMA permite filtrar por estado (pendiente de pago, pagado, en preparación, enviado, entregado, cancelado) mostrando la cantidad de cada uno.
- RF-06 (HU-21): EL SISTEMA permite buscar por número de pedido, nombre o teléfono del cliente.
- RF-07 (HU-21): EL SISTEMA muestra en el menú/navegación del panel un contador de pedidos pendientes de pago.
- RF-08 (HU-21): SI no hay pedidos para el criterio actual, ENTONCES muestra un mensaje claro. La vista es usable en móvil como tarjetas y en escritorio como tabla.

### HU-22 - Detalle y estados del pedido
- RF-09 (HU-22): EL SISTEMA exige sesión de administrador verificada en servidor para ver detalle y cambiar estado.
- RF-10 (HU-22): EL SISTEMA muestra cliente, enlace "Abrir chat de WhatsApp" al teléfono del cliente, forma de entrega y dirección, productos con precio histórico (`unitPrice`), envío, total, estado actual y fecha de cada cambio de estado.
- RF-11 (HU-22): EL SISTEMA permite avanzar estados solo en orden: `PENDING_PAYMENT -> PAID -> IN_PREPARATION -> SHIPPED -> DELIVERED`. SI se intenta saltar, retroceder o aplicar transición inválida, ENTONCES el servidor rechaza el cambio.
- RF-12 (HU-22): CUANDO el admin cancela un pedido en `PENDING_PAYMENT`, EL SISTEMA pide confirmación con el texto "Se repondrá el stock del pedido" y repone el stock de cada color en una sola operación atómica. Aplica aunque el producto esté inactivo.
- RF-13 (HU-22): SI el pedido está `CANCELED` o `DELIVERED`, ENTONCES EL SISTEMA no permite modificarlo. `SHIPPED` solo puede avanzar a `DELIVERED`.
- RF-14 (HU-22): SI dos cambios concurrentes afectan el mismo pedido, ENTONCES solo el primero válido se aplica y el segundo recibe aviso claro sin aplicarse.
- RF-15 (HU-22): CUANDO se marca como `SHIPPED`, EL SISTEMA no solicita guía en esta HU. La guía/forma de entrega se gestionará en HU-25.
- RF-16 (HU-22): EL SISTEMA registra la fecha de cada cambio de estado en los campos correspondientes del pedido.

### HU-19 - Verificar pago y marcar pagado
- RF-17 (HU-19): DESDE el detalle, CUANDO el pedido está en `PENDING_PAYMENT`, EL SISTEMA muestra "Marcar como pagado" y abre diálogo: "¿Confirmas que recibiste el pago de $X del pedido #N?".
- RF-18 (HU-19): SI `shippingCostConfirmed=false`, ENTONCES el administrador debe ingresar el costo de envío antes de marcar pagado; EL SISTEMA recalcula total y marca el envío como confirmado; desde ese momento el pedido no vuelve a quedar "por confirmar".
- RF-19 (HU-19): SI el plazo de 3 horas venció pero el pedido no está cancelado, ENTONCES EL SISTEMA permite marcar como pagado con advertencia visible.
- RF-20 (HU-19): CUANDO se marca pagado, EL SISTEMA guarda `paidAt` y `paidByAdminId` (admin autenticado).
- RF-21 (HU-19): EL SISTEMA evita doble aplicación por doble clic/reintento concurrente; no repite el cambio ni duplica efectos.
- RF-22 (HU-19): EL SISTEMA no guarda ni solicita datos de tarjetas ni de cuenta bancaria.
- RF-23 (HU-19): SI el pedido está `CANCELED`, ENTONCES EL SISTEMA rechaza marcarlo como pagado.

## Requisitos no funcionales
- RNF-01: Todas las acciones admin que cambian pedidos exigen sesión verificada en servidor, validan transición/estado y tienen prueba automatizada (DoD Sprint 5).
- RNF-02: Cambios de estado, confirmación de envío y reposición de stock son atómicos y seguros ante concurrencia.
- RNF-03: No se registran datos sensibles/PII innecesaria en logs; no se manejan datos de pago.
- RNF-04: Lista/detalle usables desde 360 px y escritorio.
- RNF-05: No romper `ItemPedido.unitPrice` histórico ni lógica existente de creación de pedidos/stock.

## Casos límite
- Pedido vencido no cancelado: puede marcarse pagado con advertencia.
- Doble clic en "Marcar como pagado" o en cambio de estado: solo un efecto.
- Dos pestañas cambian el mismo pedido: segundo recibe aviso, sin aplicar.
- Cancelar repone stock incluso si producto inactivo.
- Interrapidísimo por confirmar: no permite marcar pagado sin costo de envío válido; al confirmar, recalcula total y `shippingCostConfirmed=true`.
- Búsqueda/filtros sin resultados: mensaje claro.

## Fuera de alcance
- Cancelación automática por vencimiento (HU-27 propuesta manual).
- Guía de envío y forma de entrega editable en detalle (HU-25).
- Correo al cliente (HU-24).
- Múltiples administradores con roles avanzados.
- Pasarela de pagos, datos de tarjetas/cuentas bancarias.

## Criterios de finalización
- Cumple criterios de aceptación HU-21, HU-22 y HU-19 provistos.
- Lint, build y test en verde.
- Pruebas cubren: tiempo restante/filtros/acceso sin sesión; transiciones válidas/inválidas, reposición stock al cancelar, concurrencia; cálculo con envío por confirmar y rechazo de pago en pedido cancelado.

## Decisiones tomadas
- "Listo para recoger": estado interno `SHIPPED`; etiqueta visible puede mostrarse como "Enviado / Listo para recoger" según forma de entrega en UI admin, sin cambiar enum ni flujo.
- Vencido no se cancela automáticamente; solo se resalta y permite pago con advertencia.
- La confirmación de costo Interrapidísimo se hace en el flujo de "Marcar como pagado" (HU-19) y persiste en `shippingCost`/`shippingCostConfirmed`/`totalAmount`.
- Concurrencia: usar condición de estado actual (`updateMany`/transacción con verificación) para evitar aplicar transición sobre estado cambiado.