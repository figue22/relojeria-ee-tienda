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
| Cuentas e imágenes del sitio (spec 019) | `tests/admin-accounts.test.mjs`, `tests/site-images.test.mjs`, `tests/admin-site-images.test.mjs`, `tests/format.test.mjs` | Parcial | Normalización/duplicado de correo, contraseña cifrada, tres claves estables, defaults y validación de clave/tipo/tamaño, persistencia por clave, conservación de la imagen anterior ante fallo y formato determinista de fechas admin. |
| Fotos en pedidos (spec 019) | `tests/order-creation.test.mjs`, `tests/admin-orders.test.mjs`, `tests/admin-orders.integration.test.mjs` | Parcial | Snapshot de imagen al crear pedido, inmutabilidad tras cambiar el producto y resolución con respaldo en el detalle admin. |
| Imágenes de iPhone (spec 020) | `tests/image-prep.test.mjs`, `tests/product-image-validation.test.mjs`, `tests/site-images.test.mjs`, `tests/admin-site-images.test.mjs` | Parcial | Detección HEIC/HEIF, redimensión proporcional sin agrandar, nombres JPG/PNG, límite de 4 MB, mensajes en español y validación servidor del nuevo límite. |
| Contenido legal | `tests/legal-content.test.mjs` | No | Cuatro secciones y anclas, regla de garantía literal, COP, Ley 1480/2011, Ley 1581/2012, sin texto provisional y enlace del checkout a `#datos-personales`. |
| Página «Quiénes somos» | `tests/about-content.test.mjs`, `tests/site-images.test.mjs` | Parcial | Dirección, horario, tres párrafos, Facebook definitivo, sin texto de prueba, formas de entrega con Interrapidísimo por confirmar y enlace `wa.me` desde el número configurado; la foto predeterminada es configurable por el panel y se resuelve con respaldo. |

## Criterio de omisión

- Fuera de CI, si no existe `DATABASE_URL`, las pruebas marcadas como dependientes de BD se omiten con mensaje explícito.
- En CI siempre existe `DATABASE_URL`; por tanto, no se acepta que las pruebas de integración aparezcan como omitidas.
- Una suite con pruebas omitidas en CI se considera incompleta y bloquea la HU.

## Aislamiento y limpieza

- Cada prueba de integración crea datos ficticios con sufijo único y limpia sus filas al terminar.
- La suite se ejecuta de forma serial para evitar colisiones sobre la base de datos compartida.
- No se usan secretos ni datos personales reales en fixtures.
- Las fechas se pasan explícitamente cuando la lógica depende de “hoy”.

## Gates previos al despliegue (spec 021)

- Hosting: Netlify Free, URL HTTPS sin dominio propio.
- Ramas y CI: rama `feat/sprint-7-hu28-despliegue`, ejecución `45870807521` en verde con lint, build y suite completa.
- Auditoría: `npm.cmd audit --omit=dev --audit-level=moderate` reportó 2 hallazgos preexistentes de `next`/`postcss`; no se aplicó `npm audit fix --force` por ser breaking change.
- Antes de publicar: verificar secretos en Netlify, migraciones aplicadas, dos cuentas admin, tres `SiteImage`, catálogo vacío y encabezados HTTP.
- Después de publicar: registrar URL real, HTTPS, rutas públicas, login admin, pedido controlado con `wa.me`, limpieza del pedido de prueba y evidencia visual 360/1280.

## Resultado de ejecución

- Ejecutado el 2026-11-26 con `DATABASE_URL`: `npm.cmd run lint` sin advertencias ni errores, `npm.cmd run build` correcto y `npm.cmd test` 207/207 (0 fallos, 0 omitidas, 0 canceladas, 0 todo), incluidas spec 019, spec 020 y dos pruebas de formato determinista de fechas admin.
- Sin `DATABASE_URL`, las pruebas con `PrismaClient` o `lib/db.ts` usan `skip: !hasDb && "DATABASE_URL no configurada"`; se verificó la guarda en los diez archivos de integración.
- CI confirmado el 2026-11-25 en PR #47: dos ejecuciones de `lint-build-test` en verde (1m29s y 1m21s).
- CI confirmado el 2026-11-26 en PR #53: dos ejecuciones de `lint-build-test` en verde (1m51s y 1m52s).
- CI confirmado el 2026-11-26 en la rama `feat/sprint-7-hu28-despliegue`: ejecución `45870807521` en verde (1m30s) antes del despliegue.
- Los warnings `MODULE_TYPELESS_PACKAGE_JSON` son informativos y no bloquean la suite.
- Despliegue publicado el 2026-11-26: ID `6b087a28a9e1b188db39e2c5`, `main` @`dfb3597`, build 56 s, 1 función, 1 edge function, 1 regla de headers y 3 redirects sin errores.
- Verificación HTTPS sobre `https://relojeria-ee-tienda.netlify.app`: `/`, `/quienes-somos`, `/legales`, `/carrito` y `/admin/login` responden 200; `/admin` redirige 307 a `/admin/login?callbackUrl=%2Fadmin`; home sin mensajes de error en consola.
- Verificación responsive en la URL pública: 360 px y 1280 px sin desbordamiento horizontal (`scrollWidth <= innerWidth`); menú móvil presente a 360 px.
- Hallazgo de headers: en el primer deploy se recibieron HSTS y `X-Content-Type-Options`, pero no `X-Frame-Options` ni `Referrer-Policy`, porque `public/_headers` no se copia al publish dir `.next` de Netlify. Corregido en `next.config.mjs`; los cuatro headers se revalidaron en producción en el deploy `6b087dced4fc0812f416ab7c` (`/` e `/images/logoRelojeriaEE.png`).
- Tras el ajuste de `next.config.mjs`: `npm.cmd run lint`, `npm.cmd run build` y `npm.cmd test` 207/207 en verde, sin fallos ni omitidas.
- `npx.cmd next start -p 3100` sobre el build local confirmó los cuatro headers (HSTS con `preload`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` y `Referrer-Policy: strict-origin-when-cross-origin`) en `/`.
- Deploy final de T7: ID `6b087dced4fc0812f416ab7c`, `main` @`0d0ff4a`, publicado tras PR #56; build 42 s, 2 reglas de headers y 3 redirects sin errores. Los cuatro headers están presentes en `/` y en `/images/logoRelojeriaEE.png`; las rutas `/`, `/quienes-somos`, `/legales`, `/carrito` y `/admin/login` responden 200.
- Smoke funcional T8 ejecutado el 2026-11-26 en producción con login admin realizado por el usuario: se crearon marca, producto y color temporales, se verificaron catálogo, filtros, detalle con color/stock, carrito, checkout con enlace a `#datos-personales` y confirmación de pedido.
- Pedido controlado `cmwxwzfwe0005l309vfr6ib43`: stock del color `QA-NEGRO` 2→1; enlace público de WhatsApp redirigió a `api.whatsapp.com` con número de pedido, producto, cantidad, entrega Interrapidísimo, total y datos del cliente; admin mostró foto histórica y enlace `wa.me` al cliente.
- Estados verificados: pendiente de pago → pagado (con confirmación manual y envío $15.000) → en preparación → enviado (guía `QA-INTER-123`, enlace de WhatsApp al cliente con pedido/entrega/guía mientras estuvo enviado) → entregado (sin acciones modificables). La guía solo se solicitó para Interrapidísimo.
- Contenido verificado en producción: cuatro secciones legales aprobadas y «Quiénes somos» con foto desde Cloudinary, dirección, horario, Facebook y WhatsApp. El aviso admin por correo no se confirmó en el panel de Resend; los logs de Netlify no mostraron error en la petición de checkout.
- Limpieza T8: pedido, ítem, sesión de confirmación, color, producto y marca temporales eliminados de la BD de producción; conteos finales `brand=0`, `product=0`, `color=0`, `order=0`, `orderItem=0`, `session=0`, `admin=2`, `siteImage=3`; catálogo y `/admin/orders` vacíos.
