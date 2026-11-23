# Plan 011 - HU-21, HU-22 y HU-19: Gestión de pedidos en admin

Estado: aprobado
Spec: `specs/011-hu-21-22-19-admin-pedidos/spec.md`

## 1. Archivos y responsabilidades

| Archivo | Responsabilidad | RF |
|---|---|---|
| `prisma/schema.prisma` | Sin migración nueva; reutiliza campos de `Order` (`status`, fechas de estado, `paidByAdminId`, `shippingCost`, `shippingCostConfirmed`, `totalAmount`, `paymentExpiresAt`) y `OrderItem.unitPrice`. | RF-10,16,18,20, RNF-05 |
| `lib/admin/orders.ts` | Dominio admin: listado paginado/filtros/búsqueda/conteos, detalle, tiempo restante/vencido, transiciones válidas, marcar pagado con envío por confirmar, cancelar con reposición atómica, guardas de concurrencia. | RF-01-23, RNF-01,02 |
| `app/admin/(panel)/orders/actions.ts` | Server actions admin (`requireAdmin`) para marcar pagado, avanzar estado y cancelar; mapea errores a mensajes claros. | RF-09,11,12,14,17,21,23, RNF-01 |
| `app/admin/(panel)/orders/page.tsx` | Lista de pedidos: tabla desktop/tarjetas móvil, estado, entrega, total/+envío por confirmar, vencimiento, paginación 20, filtros con conteo, búsqueda, vacío. | RF-01-08, RNF-04 |
| `app/admin/(panel)/orders/[id]/page.tsx` | Detalle: datos cliente/entrega, WhatsApp, ítems con precio histórico, envío/total, estado, fechas por estado, acciones según estado. | RF-09,10,13,15,16,17,18,19,22,23 |
| `app/admin/(panel)/orders/_components/*` | Componentes UI (filtros, badge estado, acciones con confirmación/diálogo, aviso concurrencia, formulario costo envío). Client components solo donde haya interacción. | RF-03,05,07,11,12,14,17,18,19,21 |
| `app/admin/(panel)/layout.tsx` | Agrega enlace “Pedidos” y contador de pedidos pendientes de pago. | RF-07 |
| `lib/whatsapp/order-message.ts` o `lib/admin/orders.ts` | Helper para normalizar teléfono y construir enlace `https://wa.me/<digits>` sin exponer PII en logs. | RF-10, RNF-03 |
| `tests/admin-orders.test.mjs` | Pruebas de helpers/dominio: tiempo restante/vencido, transiciones válidas/inválidas, recálculo envío por confirmar. | RF-03,11,18,19,23 |
| `tests/admin-orders.integration.test.mjs` (o equivalente existente) | Integración DB: acceso sin sesión/guardas, filtros/listado, marcar pagado, cancelación repone stock incluso producto inactivo, concurrencia/doble clic, cancelado no pagable. | RNF-01,02,05 |

## 2. Diseño técnico

### 2.1 Listado y consultas
```text
listAdminOrders({ status, q, page }):
  requireAdmin() en page/action caller
  where = AND(status?, OR(orderId contains q, customerName contains insensitive, customerPhone contains q))
  total = count(where)
  items = findMany(where, orderBy createdAt desc, skip/take 20, include items count/summary needed)
  counts = groupBy(status) for same base search? (counts por filtro visibles; usar consulta separada)
  pendingCount = count(status=PENDING_PAYMENT)
  return DTO con labels, totalLabel/shippingPending, remaining/expired
```
- Búsqueda por número: comparar contra `id` (contains/equals según formato); nombre/teléfono `contains` insensitive.
- Conteos por estado: una consulta `groupBy` por `status`; mostrar 0 en estados ausentes.
- “Vencido”: `status==PENDING_PAYMENT && paymentExpiresAt <= now`.

### 2.2 Transiciones y concurrencia
```text
allowed: PENDING_PAYMENT->PAID->IN_PREPARATION->SHIPPED->DELIVERED
cancel: only PENDING_PAYMENT -> CANCELED

advanceOrderStatus(orderId, next, adminId):
  requireAdmin(); validate next in allowed[currentExpected]
  result = updateMany where id=orderId AND status=currentExpected data {status:next, <statusAt>:now}
  if count==0 -> leer estado actual y retornar conflicto/invalid transition
```
- El segundo cambio concurrente falla por condición de estado y recibe aviso claro; no aplica.
- Doble clic: misma guarda condicional/idempotencia por estado actual; segunda llamada no repite efecto.

### 2.3 Marcar como pagado (HU-19)
```text
markOrderPaid(orderId, adminId, shippingCostInput?):
  requireAdmin(); dialog confirm en UI
  tx:
    order = findUnique with items
    if status!=PENDING_PAYMENT -> reject (incl. CANCELED)
    if shippingCostConfirmed==false:
      require valid shippingCostInput (COP integer >=0)
      total = sum(unitPrice*qty)+shippingCost
      shippingCostConfirmed=true
    else total unchanged
    updateMany where id=orderId AND status=PENDING_PAYMENT
      data {status:PAID, paidAt:now, paidByAdminId, shippingCost,totalAmount,shippingCostConfirmed}
    if count==0 -> conflict
```
- Vencido pero no cancelado: UI muestra advertencia; servidor permite si sigue `PENDING_PAYMENT`.
- No guarda datos de tarjetas/cuenta bancaria.

### 2.4 Cancelar (HU-22)
```text
cancelPendingOrder(orderId):
  requireAdmin(); UI confirm "Se repondrá el stock del pedido"
  tx:
    claim = updateMany where id=orderId AND status=PENDING_PAYMENT data {status:CANCELED,canceledAt:now}
    if count==0 -> conflict/not allowed
    items = findMany orderItems by orderId
    for each item: increment color.stock by quantity (updateMany by colorId) // aunque producto inactivo
  revalidate /admin/orders, /admin/orders/[id], catalog/product pages affected if needed
```
- Reposición atómica en la misma transacción; no depende de `product.active`.
- Si falla a mitad, transacción rollback completo.

## 3. Decisiones

- **Sin migración** (elegida): campos necesarios ya existen en `Order`. *Descartado:* agregar enum/campos nuevos; innecesario y amplía riesgo.
- **Concurrencia por `updateMany` condicionado + transacción** (elegida): simple, atómica, cubre doble clic y dos pestañas. *Descartado:* locks explícitos complejos.
- **Costo Interrapidísimo al marcar pagado** (elegida): cumple HU-19; persiste antes de pasar a PAID. *Descartado:* editar envío en detalle (HU-25).
- **Conteos por `groupBy`** (elegida): evita cargar todos los pedidos. *Descartado:* filtrar en memoria.
- **WhatsApp `wa.me` normalizado** (elegida): sin API Business, sin exponer PII en logs. *Descartado:* construir mensaje completo con datos sensibles en logs.

## 4. Verificación
- `npm.cmd run lint`, `npm.cmd run build`, `npm.cmd test`.
- Manual: lista con filtros/búsqueda/paginación/contador/vencido; detalle con WhatsApp y fechas; marcar pagado con envío por confirmar; vencido con advertencia; cancelar repone stock; dos pestañas/concurrencia muestra aviso; sin sesión redirige/login.