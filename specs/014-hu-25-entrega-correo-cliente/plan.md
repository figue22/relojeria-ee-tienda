# Plan 014 — HU-25: Registro de entrega y correo al cliente

Estado: aprobado; implementado y verificado

## 1) Resumen técnico

Implementar HU-25 reutilizando `Order.deliveryMethod` y `Order.shippingGuide`; no se requiere migración. La entrega elegida por el cliente no se edita en admin: solo cuando es `INTERRAPIDISIMO` se muestra un campo para registrar o corregir la guía; `STORE_PICKUP` y `LOCAL_DELIVERY` avanzan de estado con la acción normal y sin formulario de entrega. Para Interrapidísimo en `IN_PREPARATION`, la acción guarda la guía y transiciona a `SHIPPED` en una sola operación condicionada. En `SHIPPED` permite corregir solo la guía sin cambiar estado ni reenviar correo. El correo al cliente es best-effort: solo se envía en la transición a `SHIPPED`, cuando hay `customerEmail` y un remitente verificado configurado. Como hoy no hay dominio verificado, el detalle deriva un enlace `wa.me` prellenado con pedido, entrega y guía para que el administrador lo abra y envíe manualmente; no se usa API de WhatsApp Business. Los mensajes de resultado se muestran 5 segundos y se limpian al cambiar de pedido.

## 2) Archivos y responsabilidades

| Archivo | Responsabilidad | RF/RNF |
|---|---|---|
| specs/014-hu-25-entrega-correo-cliente/spec.md | Contrato aprobado. | - |
| specs/014-hu-25-entrega-correo-cliente/plan.md | Decisiones técnicas. | - |
| specs/014-hu-25-entrega-correo-cliente/tasks.md | Tareas verificables. | - |
| lib/admin/shipping.ts | Normalización pura de la guía y etiqueta de la entrega elegida por el cliente. | RF-01,02,03, RNF-02,06 |
| lib/admin/orders.ts | Exponer `shippingGuide` en el detalle; dominio de persistencia atómica de la guía sin cambiar `deliveryMethod`. | RF-01,03,04,05,05b,10,11, RNF-01,06 |
| lib/email/customer-shipping-email.ts | Constructor de correo y envío best-effort a cliente con remitente configurable. | RF-07,08,09, RNF-02,03 |
| lib/whatsapp/shipping-message.ts | Constructor del mensaje y URL `wa.me` prellenada con pedido, entrega y guía. | RF-07b,09, RNF-02,05 |
| app/admin/(panel)/orders/actions.ts | Server action con `requireAdmin()`, lectura de FormData, revalidación y resultado visible. | RF-01,03,06,07b,10, RNF-01 |
| app/admin/(panel)/orders/_components/OrderStatusActions.tsx | Avance normal sin formulario para entrega local/recogida; modal solo de guía para Interrapidísimo; mensaje temporal y enlace de WhatsApp. | RF-01,02,03,07b,09,10,11, RNF-04,07 |
| app/admin/(panel)/orders/[id]/page.tsx | Mostrar guía guardada, derivar enlace de WhatsApp para pedidos `SHIPPED` y pasarlo al componente de acciones. | RF-03,07b,11, RNF-04,07 |
| .env.example | Documentar `CUSTOMER_EMAIL_FROM` como remitente verificado opcional. | RF-07,08, RNF-03 |
| README.md, MEMORY.md, AGENTS.md | Alinear estado, configuración y decisiones. | DoD |
| tests/shipping-registration.test.mjs | Tests unitarios de validación/reglas de correo. | RF-02,03,07,08,09 |
| tests/shipping-registration.integration.test.mjs | Tests DB de transición, corrección y concurrencia. | RF-04,05,05b,10,11 |
| tests/customer-shipping-email.test.mjs | Tests de contenido/config/fallo de correo. | RF-07,08,09, RNF-03 |
| tests/shipping-whatsapp.test.mjs | Tests de mensaje/URL de WhatsApp y teléfono inválido. | RF-07b, RNF-02,05 |

## 3) Decisiones técnicas

- **Sin migración:** `shippingGuide` ya existe y no se usa; `deliveryMethod` ya existe. No se agrega un campo de "forma de entrega al enviar" separado para evitar duplicar verdad.
- **Un solo registro atómico:** para `IN_PREPARATION -> SHIPPED` con Interrapidísimo, se usa `updateMany` condicionado con `status: "IN_PREPARATION"` y datos `status`, `shippedAt`, `shippingGuide`. Si `count !== 1`, se devuelve `conflict`/`already_applied` y no se envía correo.
- **Corrección en `SHIPPED`:** se usa `updateMany` condicionado con `status: "SHIPPED"`; no toca `shippedAt`, `deliveryMethod`, totales ni stock y no reenvía correo.
- **Entrega elegida en checkout:** es fija y el admin no puede editarla. `STORE_PICKUP`/`LOCAL_DELIVERY` avanzan con `advanceStatusAction`, sin modal ni campo de guía. No se modifica el precio ni el total calculado en checkout.
- **Guía:** `normalizeShippingGuideInput` recorta espacios, limita longitud (máx. 100) y devuelve `null` para vacío. El servidor comprueba que el pedido tenga `deliveryMethod: "INTERRAPIDISIMO"` antes de exigir y guardar la guía; para los otros métodos rechaza el registro de guía.
- **Correo:** se agrega `CUSTOMER_EMAIL_FROM` a `.env.example`. `sendCustomerShippingEmail` usa `RESEND_API_KEY` y `CUSTOMER_EMAIL_FROM`; si falta cualquiera o falta `customerEmail`, devuelve `missing_config`/`missing_recipient` sin lanzar. Fallo de red/API devuelve `send_failed`, con warning que solo incluye `orderId` y status.
- **Contenido del correo:** número corto del pedido, forma de entrega legible y guía solo si existe. Sin total, dirección, teléfono ni PII adicional. Texto y HTML con escape.
- **Resultado admin:** la acción devuelve mensajes distintos para guardado sin correo, guardado con correo y guardado con fallo de correo. El estado del pedido se considera exitoso aunque el correo falle. El enlace de WhatsApp se calcula en la página, no en el resultado de la acción, y el mensaje nunca afirma que el WhatsApp ya fue enviado.
- **UI:** dentro de `OrderStatusActions`, el botón "Marcar enviado"/"Corregir guía" abre un modal solo cuando `deliveryMethod === "INTERRAPIDISIMO"`; para los demás métodos se usa el botón normal "Marcar enviado". El modal contiene únicamente el campo de guía. El enlace «Abrir WhatsApp para avisar al cliente» se muestra con `target="_blank"` mientras `status === "SHIPPED"` y exista URL válida. En `DELIVERED/CANCELED` no se muestra formulario. Responsive desde 360 px.
- **Mensajes efímeros y enlace persistente:** un estado local con `useEffect` limpia cada mensaje a los 5 segundos y al cambiar `orderId`; la limpieza también ocurre al iniciar otra acción. El enlace de WhatsApp se calcula en la página desde `status`, teléfono, entrega y guía; se muestra mientras `status === "SHIPPED"` y no depende del mensaje temporal.
- **Pruebas:** lógica pura con `node --test`; integración con BD real para transición/corrección/concurrencia; correo con `fetchFn` inyectado. Sin dependencias nuevas.

## 4) Interfaces y seudocódigo

```ts
function normalizeShippingGuideInput(value): string | null
  trimmed = value.trim().replace(/\s+/g, " ")
  return trimmed && trimmed.length <= 100 ? trimmed : null

async function recordShippingRegistration(db, { orderId, guideInput, now }): Promise<Result>
  existing = findUnique(orderId)
  if !existing => not_found
  if existing.deliveryMethod !== INTERRAPIDISIMO => error guide_not_allowed
  guide = normalizeShippingGuideInput(guideInput)
  if !guide => error invalid_guide
  if existing.status === IN_PREPARATION:
    claimed = updateMany({ id, status: IN_PREPARATION }, { status: SHIPPED, shippedAt: now, shippingGuide: guide })
    if claimed.count !== 1 => conflict/already_applied
    return { ok: true, transitioned: true, order: existing-with-new-guide }
  if existing.status === SHIPPED:
    updated = updateMany({ id, status: SHIPPED }, { shippingGuide: guide })
    if updated.count !== 1 => conflict
    return { ok: true, transitioned: false, order: ... }
  return invalid_transition/cannot_modify

async function recordShippingAction(orderId, formData)
  session = requireAdmin()
  result = recordShippingRegistration(db, { orderId, guideInput: formData.get("shippingGuide") })
  if !result.ok => message
  if result.transitioned:
    email = await sendCustomerShippingEmail(...)
    message = email outcome
  revalidateOrderViews(orderId)
  return state with message
```

## 5) Estrategia de pruebas

- `shipping-registration.test.mjs`: guía vacía; guía con espacios; guía >100; entrega local/recogida rechaza registro de guía; estados finales rechazados; `SHIPPED` permite corrección.
- `shipping-registration.integration.test.mjs`: pedido Interrapidísimo en preparación pasa a enviado y guarda guía sin alterar `deliveryMethod`; pedido enviado corrige guía sin tocar `shippedAt`; doble registro concurrente solo aplica uno; pedido cancelado/entregado no cambia; pedido local/recogida rechaza guía.
- `customer-shipping-email.test.mjs`: asunto/cuerpo con id, entrega y guía; sin guía; sin config; sin correo de cliente; fallo `fetchFn`; warning sin PII.
- `shipping-whatsapp.test.mjs`: mensaje con id/entrega/guía, URL codificada, teléfono con 57/espacios, teléfono inválido y enlace solo cuando el estado es `SHIPPED`.
- Comandos: `npm.cmd test`, `npm.cmd run lint`, `npm.cmd run build`.

## 6) Riesgos y mitigación

- **Doble envío por doble clic/dos pestañas:** la transición condicionada garantiza que solo quien gana el `updateMany` envía correo.
- **Remitente no verificado:** no se envía correo; se muestra aviso al administrador y se ofrece el enlace de WhatsApp prellenado como canal operativo.
- **Corrección tardía:** si el administrador corrige una guía después del envío, no se reenvía correo (decisión aprobada); el detalle admin queda con el dato correcto.
- **Datos históricos:** no se recalcula ni se guarda un nuevo total; solo cambian `shippingGuide`/`shippedAt`, nunca `deliveryMethod`.

## 7) Fuera de alcance técnico

- HU-24 (correo de confirmación al crear pedido).
- Reenvío manual o automático de correo.
- Integración con transportadora.
- Cambios de esquema o migraciones.
- Cambios en checkout, precios, stock o WhatsApp.
