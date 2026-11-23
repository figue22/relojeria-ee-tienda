# Tareas 008 — HU-16, HU-17 y HU-18: Checkout, entrega y confirmación de pedido

Estado: completada (T1-T9 implementadas y verificadas con lint/build/test)

Spec: `specs/008-hu-16-17-18-checkout-pedido/spec.md` (aprobada) — Plan: `specs/008-hu-16-17-18-checkout-pedido/plan.md` (aprobado)

- [x] **T1. Esquema y migración de pedido para checkout.** RF-03, RF-10, RF-11, RF-12, RF-19, RNF-02
  - Hecho cuando: `prisma/schema.prisma` y la migración amplían `Order` con los campos necesarios para checkout/confirmación (dirección y campos de entrega condicionales, `shippingCost`, `shippingCostConfirmed`, `dataConsentAcceptedAt`, `paymentExpiresAt`, observaciones y contacto según spec) manteniendo compatibilidad con el modelo existente; `prisma generate`/migración quedan consistentes.

- [x] **T2. Reglas y costos de entrega puros con pruebas.** RF-09, RF-10, RF-11, RF-12, RF-13, RF-14, RF-15, RNF-03, RNF-05
  - Hecho cuando: `lib/delivery.ts` define en un único lugar las opciones/tarifas (recoger en local, domicilio Chinchiná $0/Manizales $6.000/Villamaría $5.000, Interrapidísimo “por confirmar”) y funciones puras para validar selección/ciudad y calcular costo/total (o “+ envío por confirmar”); `tests/delivery.test.mjs` pasa con `node --test` cubriendo costos, caso por confirmar y rechazos de opciones/ciudades inválidas.

- [x] **T3. Validación y normalización de checkout puras con pruebas.** RF-02, RF-04, RF-05, RF-06, RF-08, RF-15, RNF-01, RNF-04, RNF-05
  - Hecho cuando: `lib/checkout/validation.ts` valida/normaliza de forma pura los datos del cliente (nombre, teléfono celular CO 10 dígitos inicia por 3 con/sin espacios, correo opcional válido, observaciones ≤300, aceptación obligatoria y campos según entrega) devolviendo errores por campo sin exponer PII; `tests/checkout-validation.test.mjs` pasa cubriendo obligatorios, teléfono, correo y observaciones.

- [x] **T4. Construcción del mensaje de WhatsApp pura con pruebas.** RF-21, RNF-04, RNF-05
  - Hecho cuando: `lib/whatsapp/order-message.ts` construye el mensaje con nº de pedido, líneas (producto, color, cantidad, precio), envío/total/datos, indicando “recoger en el local” o “+ envío por confirmar” según corresponda, e incluye resumen esencial si excede un tamaño práctico; `tests/whatsapp-message.test.mjs` pasa con `node --test`.

- [x] **T5. Creación transaccional del pedido y pruebas críticas de BD.** RF-17, RF-18, RF-19, RF-20, RNF-02, RNF-03, RNF-05
  - Hecho cuando: `lib/orders/create-order.ts` revalida contra BD (carrito no vacío, variantes activas con stock, precios) y recalcula totales/costo y vencimiento con `now`+`PAYMENT_TIMEOUT_HOURS`, y en una transacción crea pedido “pendiente de pago” con ítems (`unitPrice` del momento), descuenta stock por color sin valores negativos y registra aceptación de datos; ante conflicto/invalidación no persiste cambios y retorna ajustes/causa. `tests/order-creation.test.mjs` pasa cubriendo atomicidad, recálculo desde BD ignorando valores del cliente y concurrencia sobre la última unidad.

- [x] **T6. Server action de confirmación de pedido.** RF-08, RF-15, RF-16, RF-17, RF-18, RF-19, RF-20, RF-22, RNF-02, RNF-03, RNF-04
  - Hecho cuando: `app/actions/order.ts` expone `submitOrder` que repite validaciones en servidor, invoca la creación transaccional sin registrar PII en logs y retorna resultado estructurado (éxito con `orderId` y URL de WhatsApp, o errores por campo/cambios de carrito/datos inválidos) sin crear pedido en caso de fallo.

- [x] **T7. Acceso y formulario de checkout (HU-16/HU-17).** RF-01, RF-02, RF-03, RF-04, RF-05, RF-06, RF-07, RF-08, RF-09, RF-10, RF-11, RF-12, RF-13, RF-16, RNF-01
  - Hecho cuando: desde carrito con ítems “Continuar con el pedido” navega a `/checkout` (carrito vacío redirige a `/carrito`); el formulario captura datos de contacto, observaciones (≤300), casilla obligatoria enlazada a `/legales` (“Política de tratamiento de datos personales”, provisional HU-29) y entrega con campos condicionales, actualiza resumen/costo/total o “+ envío por confirmar” al instante, limpia campos no aplicables, muestra errores por campo conservando datos, usa teclados adecuados y deshabilita confirmación con estado “Guardando…” durante el envío, en móvil (≥360 px) y escritorio.

- [x] **T8. Confirmación provisional y flujo WhatsApp/carrito (HU-18/HU-15).** RF-18, RF-20, RF-21, RF-22, RF-23, RNF-01
  - Hecho cuando: ante éxito, el carrito se vacía (`clearCart`), se abre WhatsApp en la misma pestaña con el mensaje generado y se muestra confirmación provisional `/pedido/[id]/confirmacion` con nº de pedido y botón de enviar/reintentar; si el guardado falla el carrito se conserva y, si hay cambios, se ajusta para reintentar con aviso; el pedido se considera creado aunque WhatsApp no se complete.

- [x] **T9. Estilos, documentación y verificación.** RNF-01, RNF-05, Criterios de finalización, DoD
  - Hecho cuando: estilos de checkout/confirmación son utilizables desde 360 px y escritorio; `npm.cmd run lint`, `npm.cmd run build` y `npm.cmd test` pasan; `README.md`, `MEMORY.md` y `specs/008-hu-16-17-18-checkout-pedido/{spec.md,plan.md,tasks.md}` reflejan el estado real. Verificación manual: flujo completo, validaciones/errores por campo, costos y limpieza por entrega, rechazo/ajuste por cambios de stock/precio, no duplicados, pedido pendiente con vencimiento 3 h y aceptación registrada, WhatsApp+reintento.



  - Corrección verificación manual: WhatsApp se abre por gesto de usuario en submit (window.location.assign) con confirmación como fallback/reintento; avisos de cart_adjustments/conflicto se preservan ante revalidación y, si el carrito queda vacío por conflicto, se muestra mensaje y acción "Volver al carrito" en vez de redirect silencioso.

