# Plan 008 — HU-16, HU-17 y HU-18: Checkout, entrega y confirmación de pedido

Estado: aprobado

Spec: `specs/008-hu-16-17-18-checkout-pedido/spec.md` (aprobada). Cubre HU-16 (RF-01–RF-08), HU-17 (RF-09–RF-15), HU-18 (RF-16–RF-23), RNF-01–RNF-05. **Dependencias:** Spec 006/007 (carrito, revalidación `getCartVariants`, persistencia/sync, `CartProvider.clearCart`), Spec 001/004/005 (catálogo activo, stock por color). HU-29 (contenido/ruta legal definitiva) y HU-20 (confirmación completa) fuera de alcance.

## 1. Archivos y responsabilidades

| Archivo/ruta | Responsabilidad | RF/RNF |
|---|---|---|
| `prisma/schema.prisma`, `prisma/migrations/*` | Ampliar `Order` para checkout/pedido: `customerPhone` normalizado, `customerAddress String?`, `customerEmail?`, `customerCity?`, `customerDepartment?`, `observations?`, `deliveryMethod`, `shippingCost Decimal(12,2)`, `shippingCostConfirmed Boolean`, `totalAmount Decimal(12,2)`, `dataConsentAcceptedAt DateTime`, `paymentExpiresAt DateTime`, `status` (ya existe), relación `items`. Migración aditiva compatible. | RF-03, RF-11, RF-12, RF-19, RNF-02, RNF-03 |
| `lib/delivery.ts` | Fuente única de reglas/tarifas de entrega: opciones, ciudades de domicilio permitidas y costos (Chinchiná 0, Manizales 6000, Villamaría 5000), Interrapidísimo `shippingCostConfirmed=false`, validación de selección/ciudad y cálculo de costo/total con `subtotal`. Constantes puras + funciones puras. | RF-09–RF-15, RNF-03 |
| `lib/checkout/validation.ts` | Validación/normalización pura de datos del cliente: nombre requerido, teléfono CO 10 dígitos inicia por 3 (acepta espacios, normaliza a dígitos), correo opcional con formato válido, observaciones opcional máx 300, aceptación de datos obligatoria, campos de entrega según opción. Devuelve errores por campo sin PII. | RF-02, RF-04–RF-06, RF-08, RF-15, RNF-01, RNF-04 |
| `lib/whatsapp/order-message.ts` | Construcción pura del mensaje de WhatsApp: nº pedido, líneas (producto, color, cantidad, precio), envío/total/datos del cliente, “recoger en el local” o “+ envío por confirmar” cuando aplique; resumen esencial si excede tamaño práctico. Número destino desde parámetro/config. | RF-21, RF-22, RNF-04 |
| `lib/orders/create-order.ts` | Lógica de creación en servidor (usa Prisma/`lib/stock.ts`): recibe input + `now` + carrito, revalida con BD (activos, stock por color, precios), recalcula subtotal/envío/total y vencimiento (`PAYMENT_TIMEOUT_HOURS`, 3h), y en `$transaction` descuenta stock (`decrementColorStock`) y crea `Order`+`OrderItem` con `unitPrice` del momento. Ante fallo no persiste cambios y retorna causa (ajustes/datos inválidos). | RF-17–RF-20, RF-22, RNF-02, RNF-03, RNF-04, RF-11(005) |
| `app/actions/order.ts` | Server action `submitOrder`: valida formulario (repite en servidor), obtiene carrito/variantes desde BD, invoca creación transaccional, sin registrar PII en logs; retorna `{ ok, orderId, whatsappUrl, fieldErrors?, cartAdjustments?, message? }`. | RF-08, RF-16–RF-20, RF-23, RNF-02–RNF-04 |
| `app/(store)/carrito/page.tsx` / `components/cart/CartPageContent.tsx` | Habilitar “Continuar con el pedido” cuando hay ítems (navega a `/checkout`); mantener revalidación/avisos existentes. Si carrito vacío, flujo de checkout redirige a carrito. | RF-01, RNF-01 |
| `app/(store)/checkout/page.tsx` | Ruta de checkout (cliente): si carrito vacío redirige a `/carrito`; renderiza formulario y resumen. | RF-01, RF-07 |
| `components/checkout/CheckoutForm.tsx` (y subcomponentes si aplica) | UI de checkout: campos RF-02, casilla con enlace provisional a `/legales` (“Política de tratamiento de datos personales”), selector de entrega y campos condicionales HU-17, resumen (subtotal, envío, total o “+ envío por confirmar”) actualizado al instante, limpieza de campos no aplicables, errores por campo conservando datos, tipos de input/tel/email, estado “Guardando…” y confirmación deshabilitada en envío. Al éxito llama `clearCart()` (HU-15) y navega a confirmación provisional con apertura de WhatsApp. | RF-01–RF-16, RF-20, RF-21, RF-23, RNF-01 |
| `app/(store)/pedido/[id]/confirmacion/page.tsx` (+ componente cliente) | Confirmación provisional: muestra nº de pedido y botón “Enviar por WhatsApp” (reintento/abrir con mensaje). Obtiene/deriva URL de mensaje de forma segura para el pedido creado. | RF-22, RF-23 |
| `app/globals.css` | Estilos responsive (≥360 px/escritorio) de checkout, errores por campo, resumen y confirmación provisional. | RNF-01 |
| `tests/checkout-validation.test.mjs` | Pruebas puras: teléfono (10 dígitos, inicia 3, con/sin espacios), correo válido si se informa, campos obligatorios, observaciones ≤300. | RF-04–RF-06, RNF-05 |
| `tests/delivery.test.mjs` | Pruebas puras: costos/resultado por opción-ciudad, “+ envío por confirmar” Interrapidísimo, rechazo de opciones/ciudades inválidas, config única. | RF-10–RF-12, RF-14, RF-15, RNF-05 |
| `tests/whatsapp-message.test.mjs` | Pruebas puras: construcción de mensaje (pedido, líneas, envío/total/datos, recoger/local, por confirmar) y resumen esencial cuando es muy largo. | RF-21, RNF-05 |
| `tests/order-creation.test.mjs` | Pruebas con BD/Prisma (patrón de tests existentes): transacción atómica (éxito todo-o-nada), recálculo de total/precios desde BD ignorando cliente, pedidos simultáneos última unidad (solo uno descuenta, sin stock negativo). | RF-17–RF-19, RNF-02, RNF-03, RNF-05, DoD |
| `README.md`, `MEMORY.md`, `specs/008-hu-16-17-18-checkout-pedido/{spec,plan,tasks}.md` | Estado, comandos, notas de alcance provisional (dirección local/enlace legal). | DoD |

> Cambios de esquema: solo ampliación de `Order` (migración). No se modifica `OrderItem` ni reglas de `unitPrice` histórico.

## 2. Funciones puras (con `now` como parámetro)

- `calculatePaymentExpiresAt(now: Date | number, hours: number): Date` (`lib/orders/create-order.ts` o `lib/orders/payment.ts`) — vence a `now + hours` (3 h). [RF-19]
- `isPaymentExpired(expiresAt: Date | number, now: Date | number): boolean` (si se requiere para lógica futura/admin) — pura con `now`. [RF-19, prep HU-22]
- `buildOrderWhatsAppMessage(input): string` (`lib/whatsapp/order-message.ts`) — sin reloj/red; recibe datos ya resueltos del pedido. [RF-21]
- `validateCheckoutInput(input)` / normalizadores (`normalizeColombianPhone`) (`lib/checkout/validation.ts`) — sin efectos, sin PII en errores. [RF-04–RF-06, RF-08]
- `getDeliveryQuote(subtotal, selection)` / `validateDeliverySelection(selection)` (`lib/delivery.ts`) — cálculo y rechazo determinista desde configuración única. [RF-10–RF-15]
- `calculateOrderTotal(subtotal, shipping): { total, shippingConfirmed, shippingCost }` (`lib/delivery.ts` o `lib/orders/pricing.ts`) — para Interrapidísimo `shippingConfirmed=false`, `shippingCost=0`, `total=subtotal`; para opciones confirmadas suma costo. [RF-11, RF-12, RF-19]

## 3. Algoritmo (pseudocódigo)

### Acceso y formulario (HU-16, HU-17)
1. `CartPageContent`: si `count/items > 0` habilitar enlace/botón a `/checkout`; si vacío mantener estado actual. [RF-01]
2. `Checkout` (cliente): esperar `hydrated`; si carrito vacío `redirect('/carrito')`. Cargar/revalidar líneas para resumen (reuso `getCartVariants`/flujo carrito) mostrando subtotal. [RF-01, RNF-03]
3. Al cambiar entrega/ciudad: `quote = getDeliveryQuote(subtotal, selection)` → actualizar resumen inmediato; limpiar campos no aplicables (p. ej. dirección al elegir recoger, ciudad/departamento al salir de Interrapidísimo, ciudad de domicilio al cambiar opción). [RF-10–RF-13]
4. Al enviar: validación cliente (feedback inmediato) + deshabilitar submit y mostrar “Guardando…”; llamar `submitOrder`. [RF-06, RF-07, RF-16]

### Confirmación en servidor (HU-18)
1. `submitOrder(input, cartItems, now=Date.now())`:
   - `fieldErrors = validateCheckoutInput(input)`; si hay errores → `{ok:false, fieldErrors}`. [RF-08]
   - Normalizar carrito (ids/cantidades > 0); si vacío → error de carrito vacío. [RF-17]
   - Consultar variantes/productos activos y stock/precio desde BD en una operación. [RF-17, RNF-03]
   - Si hay no disponibles/stock insuficiente o precios cambiados: calcular `cartAdjustments` y devolver `{ok:false, cartAdjustments, message}` sin mutar BD. [RF-18]
   - `delivery = validateDeliverySelection/getDeliveryQuote(subtotalBD, input.delivery)`; si inválida → rechazo. [RF-15]
   - `expiresAt = calculatePaymentExpiresAt(now, PAYMENT_TIMEOUT_HOURS)`.
2. Transacción `$transaction`:
   - Por cada ítem (orden estable) `ok = decrementColorStock(tx, colorId, qty)`; si `!ok` lanzar/abortar (conflicto de stock). [RF-19]
   - Crear `Order` (PENDING_PAYMENT, totales/costo/confirmado, datos cliente/entrega, `dataConsentAcceptedAt=now`, `paymentExpiresAt`) y `OrderItem`s con `unitPrice` del momento. [RF-19, RNF-02]
3. Si transacción falla por stock concurrente → devolver ajustes/estado reintentable (sin pedido). [RF-18, RNF-02]
4. Si éxito → construir `whatsappUrl` (`NEXT_PUBLIC_WHATSAPP_NUMBER` o config servidor equivalente) con mensaje; responder `{ok:true, orderId, whatsappUrl}`. [RF-21, RF-22]

### Post-éxito en cliente
1. Si `ok`: `clearCart()` (vacía contenido y persistencia, HU-15 RF-06), navegar a `/pedido/[orderId]/confirmacion?wa=...` (o recuperar mensaje) y abrir WhatsApp en la misma pestaña (`window.location.href = whatsappUrl`). [RF-20, RF-21, RF-23]
2. Confirmación provisional: muestra nº de pedido y botón que abre `whatsappUrl` (reintento) aunque el primer intento no se complete. [RF-22, RF-23]
3. Si `!ok` por ajustes: actualizar carrito con `cartAdjustments` (reuso `replaceItems`/lógica de reconciliación) y mostrar cambios; conservar datos del formulario. [RF-18, RNF-01]

## 4. Interfaz

- **Carrito:** “Continuar con el pedido” habilitado con ítems, navega a checkout. [RF-01]
- **Checkout:** formulario (nombre, teléfono, correo opcional, observaciones ≤300, casilla datos con enlace a `/legales` texto “Política de tratamiento de datos personales”), entrega (recoger local / domicilio Chinchiná-Manizales-Villamaría + dirección / Interrapidísimo + ciudad, departamento, dirección), resumen dinámico (subtotal, envío, total o “+ envío por confirmar”), errores por campo, “Confirmar pedido” → “Guardando…” deshabilitado durante proceso. Responsive ≥360 px. [RF-02–RF-07, RF-09–RF-13, RF-16, RNF-01]
- **Confirmación provisional:** nº de pedido y botón “Enviar por WhatsApp”. [RF-23]

## 5. Decisiones justificadas (y alternativa descartada)

| Decisión | Justificación | Alternativa descartada |
|---|---|---|
| **Lógica crítica en `lib/` pura (validación, delivery, mensaje, expiración, pricing)** | Cumple constitución (lógica separada de UI) y permite pruebas `node --test` deterministas exigidas por RNF-05/DoD. | Validar/calcular en componentes o solo en server action sin helpers puros (difícil de probar). |
| **Fuente única `lib/delivery.ts` para tarifas/reglas** | Exigido por RF-14; evita divergencia UI/servidor. | Hardcodear costos en formulario y repetir en servidor (riesgo de inconsistencia). |
| **Transacción Prisma con `decrementColorStock` condicional por ítem** | Garantiza atomicidad (RNF-02) y evita stock negativo en concurrencia (RF-19) reutilizando patrón probado en `lib/stock.ts`. | Decrementos fuera de transacción o verificación previa sin condición atómica (oversell). |
| **Modelo `shippingCostConfirmed=false` + `shippingCost=0` + `total=subtotal` para Interrapidísimo** | Representa “costo por confirmar” sin inventar monto y permite mostrar “+ envío por confirmar” (RF-12, RF-19) manteniendo total numérico consistente. | Inventar tarifa, bloquear Interrapidísimo o almacenar total inconsistente. |
| **`customerAddress` (y campos condicionales) anulables según entrega** | Recoger en local no requiere dirección (RF-10); evita datos ficticios y refleja validez por opción. | Forzar cadena no vacía con placeholder (datos engañosos). |
| **Casilla de datos enlaza a `/legales` con texto “Política de tratamiento de datos personales” (provisional)** | HU-29 no está implementada; da cumplimiento navegable inmediato y se ajusta en Sprint 6 sin bloquear HU-16. | Omitir enlace o inventar ruta/contenido legal definitivo. |
| **Confirmación provisional en `/pedido/[id]/confirmacion` con botón de reintento** | Cumple RF-22/RF-23 sin adelantar HU-20; pedido persiste aunque falle apertura de WhatsApp. | Depender solo del `wa.me` sin pantalla de respaldo. |

## 6. Estrategia de tests con `node --test`

| Prueba | Archivo | Cubre |
|---|---|---|
| Teléfono CO válido/inválido (10 dígitos, inicia 3, con/sin espacios), correo opcional válido, obligatorios, observaciones ≤300 | `tests/checkout-validation.test.mjs` | RF-04–RF-06, RNF-05 |
| Costos por opción/ciudad (recoger/local, Chinchiná/Manizales/Villamaría) y “por confirmar” Interrapidísimo; rechazo de opción/ciudad inválida | `tests/delivery.test.mjs` | RF-10–RF-12, RF-14, RF-15, RNF-05 |
| Construcción de mensaje WhatsApp (nº, líneas, envío/total/datos, recoger local, por confirmar, resumen esencial si largo) | `tests/whatsapp-message.test.mjs` | RF-21, RNF-05 |
| Transacción atómica: crea pedido+ítems y descuenta stock o no persiste nada ante fallo | `tests/order-creation.test.mjs` | RF-19, RNF-02, RNF-05 |
| Concurrencia última unidad: dos intentos simultáneos → un éxito, otro sin pedido y sin stock negativo | `tests/order-creation.test.mjs` | RF-19, RNF-02, RNF-05, DoD |
| Recálculo desde BD: ignora precios/total enviados por cliente y usa valores actuales de BD | `tests/order-creation.test.mjs` | RF-17, RNF-03, RNF-05 |

- **Ejecución:** `npm.cmd test` (`node --experimental-strip-types --test`). Pruebas puras sin BD; pruebas de creación/concurrencia requieren `DATABASE_URL` y limpieza/aislamiento de datos (alineado a tests existentes).
- **Verificación manual (DoD):** flujo carrito→checkout→confirmación (validaciones por campo, actualización instantánea de envío, limpiar campos, redirect carrito vacío, “Guardando…” sin duplicados), pedido persistido con vencimiento 3 h y aceptación registrada, WhatsApp abierto + confirmación provisional con reintento, ajustes ante cambios de stock/precio, responsive 360 px/escritorio, `npm.cmd run lint`, `npm.cmd run build`, `npm.cmd test` en verde.

## 7. Trazabilidad HU → RF
- HU-16: RF-01–RF-08
- HU-17: RF-09–RF-15
- HU-18: RF-16–RF-23
- Transversales: RNF-01 (UX/responsive), RNF-02 (atomicidad/concurrencia), RNF-03 (cálculo autoritativo), RNF-04 (PII/secretos), RNF-05 (pruebas críticas)
