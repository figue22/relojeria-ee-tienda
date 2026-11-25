# Plan de pruebas — Relojería EE

## Objetivo

Documentar los flujos críticos cubiertos por pruebas automáticas, cómo ejecutar la suite y qué pruebas dependen de base de datos. Este plan acompaña a HU-26, HU-29 y a la constitución del proyecto: lint, compilación y pruebas se ejecutan en CI antes de fusionar en `main`.

## Comandos

| Comando | Uso |
|---|---|
| `npm.cmd run lint` | Verificación estática en local. |
| `npm.cmd run build` | Compilación y comprobación de tipos en local. |
| `npm.cmd test` | Suite completa con `node --test`, ejecución serial. |
| `npx prisma migrate deploy` | Aplicar estructura vigente a una base de datos de pruebas antes de `npm test`. |
| `npm.cmd test` sin `DATABASE_URL` | Ejecuta pruebas puras; omite explícitamente las de integración. |

En CI se usa Node 24, un servicio PostgreSQL temporal, `DATABASE_URL` apuntando a esa instancia y `npx prisma migrate deploy` antes de `npm test`.

## Flujos críticos

| Flujo | Archivos de prueba | Depende de BD | Cubre |
|---|---|---:|---|
| Carrito | `tests/cart-logic.test.mjs`, `tests/cart-storage.test.mjs` | No | Agregar, incrementar, actualizar y quitar ítems; límite por stock; totales COP; persistencia v1, TTL, datos dañados y versión incompatible. |
| Pedido | `tests/order-creation.test.mjs`, `tests/checkout-validation.test.mjs`, `tests/delivery.test.mjs`, `tests/order-confirmation-session.test.mjs` | Parcial | Recálculo desde BD, precio histórico, atomicidad, consentimiento, entrega, confirmación opaca y omisión de PII. |
| Stock por color | `tests/stock-operations.test.mjs`, `tests/product-detail.test.mjs`, `tests/admin-color-removal.test.mjs`, `tests/product-price-isolation.test.mjs` | Parcial | Decremento e incremento, rechazo de stock negativo, concurrencia sin sobreventa, disponibilidad por color, no borrar colores con pedidos y precio histórico intacto. |
| Pedidos admin | `tests/admin-orders.test.mjs`, `tests/admin-orders.integration.test.mjs`, `tests/admin-orders-concurrency.test.mjs` | Parcial | Transiciones, pago, cancelación, reposición de stock, guía obligatoria y doble acción concurrente. |
| Seguridad | `tests/auth-*.test.mjs`, `tests/security-rate-limit.test.mjs`, `tests/order-rate-limit.integration.test.mjs` | Parcial | Sesión, inactividad, bloqueo, hash de contraseñas, rate limit y acceso admin. |
| Correo y WhatsApp | `tests/admin-order-email.test.mjs`, `tests/customer-shipping-email.test.mjs`, `tests/whatsapp-message.test.mjs`, `tests/shipping-whatsapp.test.mjs` | No | Correo best-effort sin PII en logs y mensajes/enlaces `wa.me` con pedido, entrega y guía. |
| Catálogo y productos | `tests/catalog.test.mjs`, `tests/catalog-inactive-product.test.mjs`, `tests/product-validation.test.mjs`, `tests/product-image-validation.test.mjs`, `tests/admin-brands*.test.mjs`, `tests/admin-color-validation.test.mjs` | Parcial | Paginación, búsqueda, filtros, visibilidad, validación de productos, imágenes y marcas. |
| Contenido legal | `tests/legal-content.test.mjs` | No | Cuatro secciones y anclas, regla de garantía literal, COP, Ley 1480/2011, Ley 1581/2012, sin texto provisional y enlace del checkout a `#datos-personales`. |
| Página «Quiénes somos» | `tests/about-content.test.mjs` | No | Dirección, horario, tres párrafos, foto y Facebook definitivos, sin texto de prueba, formas de entrega con Interrapidísimo por confirmar y enlace `wa.me` desde el número configurado. |

## Criterio de omisión

- Fuera de CI, si no existe `DATABASE_URL`, las pruebas marcadas como dependientes de BD se omiten con mensaje explícito.
- En CI siempre existe `DATABASE_URL`; por tanto, no se acepta que las pruebas de integración aparezcan como omitidas.
- Una suite con pruebas omitidas en CI se considera incompleta y bloquea la HU.

## Aislamiento y limpieza

- Cada prueba de integración crea datos ficticios con sufijo único y limpia sus filas al terminar.
- La suite se ejecuta de forma serial para evitar colisiones sobre la base de datos compartida.
- No se usan secretos ni datos personales reales en fixtures.
- Las fechas se pasan explícitamente cuando la lógica depende de “hoy”.

## Resultado de ejecución

- Ejecutado el 2026-11-25 con `DATABASE_URL`: `npm.cmd run lint` sin advertencias ni errores, `npm.cmd run build` correcto y `npm.cmd test` 171/171 (0 fallos, 0 omitidas, 0 canceladas, 0 todo), tras agregar cinco pruebas de contenido de HU-30 a las 166 de HU-29.
- Sin `DATABASE_URL`, las pruebas con `PrismaClient` o `lib/db.ts` usan `skip: !hasDb && "DATABASE_URL no configurada"`; se verificó la guarda en los diez archivos de integración.
- CI confirmado el 2026-11-25 en PR #47: dos ejecuciones de `lint-build-test` en verde (1m29s y 1m21s).
- Los warnings `MODULE_TYPELESS_PACKAGE_JSON` son informativos y no bloquean la suite.
