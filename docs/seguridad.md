# Checklist de seguridad (HU-27)

Estado: revisión MVP completada y smoke de despliegue verificado; queda validación visual pendiente de HU-27 en navegador
Fecha: 2026-11-25
Alcance: accesos, validaciones, secretos, límites de subida, rate limit de pedidos, privacidad/logs y configuración.

## Resumen

| Control | Estado | Evidencia | Hallazgos / acción |
|---|---|---|---|
| Accesos admin server-side | Cumple | middleware.ts, lib/auth/require-admin.ts, acciones app/admin/(panel)/**/actions.ts (incluidas accounts y site-images) usan requireAdmin() | Middleware es primera barrera; la autorización real vive en servidor. |
| Validación checkout en servidor | Cumple | lib/checkout/validation.ts, app/actions/order.ts | Rechaza datos inválidos antes de crear pedido. |
| Rate limit creación de pedidos | Cumple | lib/security/rate-limit.ts, lib/orders/order-rate-limit.ts, app/actions/order.ts, prisma/schema.prisma (OrderRateLimitHit) | 5 pedidos/hora/IP, ventana rodante 60 min, hash HMAC no reversible, sin IP en texto plano. |
| Límites de subida de imágenes | Cumple | lib/admin/product-image.ts, lib/admin/site-images.ts, lib/storage/images.ts, app/admin/(panel)/products/actions.ts, app/admin/(panel)/site-images/actions.ts | JPG/PNG/WebP o HEIC/HEIF del iPhone convertido en navegador, máx 4 MB, validado en servidor para productos e imágenes del sitio. |
| Registro de despacho HU-25 | Cumple | lib/admin/shipping.ts, lib/admin/orders.ts, app/admin/(panel)/orders/actions.ts | Acción admin en servidor; valida guía; `updateMany` condicionado; no cambia precios ni stock. |
| Correo/WhatsApp al cliente | Cumple con configuración opcional | lib/email/customer-shipping-email.ts, lib/whatsapp/shipping-message.ts | Sin dominio verificado se omite correo y se ofrece enlace `wa.me`; logs sin PII. |
| Secretos y configuración | Cumple | .env.example, .gitignore ignora .env*, no secretos hardcodeados en código revisado | Mantener secretos solo en entorno/Netlify. |
| Datos de pago | Cumple (MVP) | Spec/README/AGENTS: sin pasarela; no se solicitan datos de tarjeta | No almacenar ni registrar datos de tarjeta/cuenta. |
| Logs y PII | Cumple con observación | lib/email/admin-order-backup.ts, lib/email/customer-shipping-email.ts | Solo orderId/status en warnings; no registrar PII/secrets/tokens ni payloads completos. |
| Dependencias/config despliegue | Cumple (spec 021) | package.json, CI run 45870807521, docs/plan-de-pruebas.md | Gates locales y CI en verde; auditoría con hallazgos documentados; headers y HTTPS verificados en T7 y smoke funcional en T8. |

## 1) Accesos admin

- **Middleware**: middleware.ts redirige /admin/* sin cookie de sesión a /admin/login?callbackUrl=....
- **Server-side guard**: lib/auth/require-admin.ts exige sesión válida con auth() y canAccessAdmin; redirige a login/expired.
- **Acciones admin**: app/admin/(panel)/products/actions.ts, brands/actions.ts, orders/actions.ts, accounts/actions.ts y site-images/actions.ts invocan requireAdmin() antes de mutar.
- **Login**: Auth.js Credentials, lockout por intentos fallidos, mensaje genérico ante credenciales inválidas (lib/auth/*).
- **Hallazgo**: cobertura correcta por patrón; mantener regla: toda nueva acción/ruta admin debe llamar requireAdmin().

## 2) Validaciones de entrada

- **Checkout**: validateCheckoutInput valida campos requeridos, teléfono, email opcional, método/ciudad de entrega y longitudes.
- **Pedido**: createOrderFromCart recalcula precios/totales desde BD y valida stock en servidor.
- **Despacho HU-25**: validateShippingGuideRegistration exige guía para Interrapidísimo, rechaza guía en entrega local/recogida y limita longitud; `deliveryMethod` elegido por el cliente no se modifica.
- **Productos admin**: validateProductInput, validateColorEntries, validateProductImage en server actions.
- **Cuentas admin**: normalizeAdminEmail y validateAdminAccount rechazan correo inválido/duplicado y contraseña corta; la contraseña se guarda solo como hash y la lista no expone secretos.
- **Imágenes del sitio**: validateSiteImageFile y isAllowedSiteImageKey rechazan clave, tipo o tamaño inválidos antes de subir; si falla Cloudinary o la persistencia se conserva la imagen anterior y el mensaje no incluye secretos.
- **Hallazgo**: no se detectó bypass server-side en flujos revisados.

## 3) Secretos

- .env.example contiene nombres de variables, sin valores sensibles reales.
- .gitignore ignora .env, .env*.local, .env.*.local.
- No se deben commitear credenciales Cloudinary/Resend/Auth/DB.
- RATE_LIMIT_HASH_SECRET opcional (si no existe usa AUTH_SECRET); documentado en .env.example.
- CUSTOMER_EMAIL_FROM opcional (remitente verificado para correos al cliente); documentado en .env.example.

## 4) Límites de subida

- validateProductImage y validateSiteImageFile aceptan image/jpeg, image/png, image/webp; las fotos HEIC/HEIF del iPhone se convierten a JPG antes de esta validación en `lib/client/prepare-image-file.ts`. Rechazan faltante cuando required, tipo inválido, tamaño inválido y > 4 MB.
- uploadProductImage y uploadSiteImage solo se ejecutan tras validación y usan credenciales Cloudinary desde env; las imágenes del sitio se suben a la carpeta `relojeria-ee/site`.

## 5) Rate limit de pedidos (implementado)

- **Objetivo**: mitigar abuso de creación de pedidos (HU-27/AGENTS).
- **Regla**: máximo 5 pedidos por IP en ventana rodante de 60 minutos.
- **Aplicación**: app/actions/order.ts llama consumeOrderRateLimit antes de validar/crear pedido; si excede, responde rate_limited con mensaje claro y no ejecuta creación de pedido, descuento de stock ni correo de respaldo.
- **Persistencia**: tabla OrderRateLimitHit (keyHash, createdAt, índice compuesto). No almacena IP en texto plano.
- **Privacidad**: keyHash = HMAC-SHA256(ip, RATE_LIMIT_HASH_SECRET || AUTH_SECRET).
- **IP ausente**: en producción usa clave conservadora unknown; en desarrollo/test omite para no bloquear local.
- **Riesgo aceptado MVP**: NAT compartido puede generar falsos positivos; sin CAPTCHA/WAF externo.

## 6) Datos personales y pagos

- La tienda no recibe ni almacena datos de tarjetas/cuentas bancarias.
- PII de pedidos se usa para operación/admin; evitar exponerla en logs o respuestas públicas.
- Confirmación pública usa sesión opaca HttpOnly (spec 010), no token en URL.
- HU-25 usa WhatsApp por enlace `wa.me`: el sistema prepara el mensaje, el administrador lo envía; no hay API de WhatsApp Business.

## 7) Logs y monitoreo

- Revisado: sendAdminOrderBackupEmail registra warning con orderId y status/fallo, sin cuerpo de correo ni PII.
- sendCustomerShippingEmail sigue el mismo patrón y nunca registra correo/telefono del cliente.
- Regla: no usar console.* con secretos, tokens, credenciales, payloads completos de checkout o datos de tarjeta.

## 8) Dependencias y configuración

- Ejecutar `npm.cmd run lint`, `npm.cmd run build` y `npm.cmd test` antes de PR.
- Auditoría ejecutada el 2026-11-26 con `npm.cmd audit --omit=dev --audit-level=moderate`: 2 hallazgos preexistentes (`next`/`postcss`); el fix exige `next@16.4.6` y es breaking change, por lo que no se aplicó `npm audit fix --force` sin aprobación.
- Para Netlify: secretos solo en variables del sitio, HTTPS obligatorio, encabezados mínimos en `next.config.mjs`, rotación de secretos y backup de BD antes de migrar o publicar.
- CSP avanzado queda documentado como pendiente no bloqueante si interfiere con scripts de Next.js; HSTS, `X-Content-Type-Options`, `X-Frame-Options` y `Referrer-Policy` están en `next.config.mjs` y se verificaron en T7 sobre la URL real. `public/_headers` queda solo como referencia de archivos estáticos porque el publish dir de Next.js en Netlify es `.next`.

## Verificación funcional HU-27 (2026-11-25)

- Ejecutado: `npm.cmd run lint`, `npm.cmd run build`, `npm.cmd test` (133/133 en verde).
- Rate limit probado sobre BD con lógica de producción: 5 pedidos permitidos, 6º rechazado con `retryAfterSeconds` ~60 min, sin crear pedido ni descontar stock.
- Los pedidos y cambios de stock de la prueba se limpiaron; contador `OrderRateLimitHit` quedó en 0.
- Mensaje del servidor verificado en código: `Has alcanzado el límite de pedidos por hora. Intenta más tarde.`; `CheckoutForm.tsx` lo muestra vía `setFormError(result.message)`.
- Pendiente para DoD estricto: comprobación visual en navegador (checkout 6º rechazo y ausencia de navegación a confirmación).

## Verificación funcional HU-25 (2026-11-25)

- Ejecutado: `npm.cmd run lint`, `npm.cmd run build`, `npm.cmd test` (152/152 en verde).
- Validación de guía probada: obligatoria en Interrapidísimo, normalizada y prohibida en entrega propia.
- Integración DB probada: transición `IN_PREPARATION -> SHIPPED` sin cambiar `deliveryMethod`, corrección de guía en `SHIPPED` sin cambiar `shippedAt`, rechazo en entrega local/recogida y estados finales, y una sola transición aplicada en concurrencia.
- UI validada visualmente: modal de guía solo para Interrapidísimo; mensajes de acciones se limpian a los 5 segundos o al cambiar de pedido; enlace de WhatsApp permanece mientras el pedido esté `SHIPPED`.
- Correo best-effort probado con config ausente, destinatario ausente, fallo de `fetchFn` y envío correcto; logs solo con `orderId`/status.

## Verificación HU-26 (2026-11-25)

- Ejecutado: `npm.cmd run lint`, `npm.cmd run build`, `npm.cmd test` (160/160 en verde, 0 omitidas).
- CI actualizado con Node 24, PostgreSQL temporal, migraciones y suite completa; ver `docs/plan-de-pruebas.md`.
- `createOrderFromCart` valida consentimiento de datos antes de consultar BD y crear pedido; delivery inválido sigue rechazándose sin persistir pedido.
- Enlace de WhatsApp probado con teléfono de 10 y 12 dígitos; mensaje incluye pedido, entrega y guía.

## Verificación previa al despliegue (spec 021, 2026-11-26)

- Ejecutado: `npm.cmd run lint` sin advertencias ni errores, `npm.cmd run build` correcto y `npm.cmd test` 207/207 (0 fallos, 0 omitidas, 0 canceladas, 0 todo).
- CI de la rama `feat/sprint-7-hu28-despliegue`: ejecución `45870807521` en verde con lint, build y suite completa.
- Hosting decidido: Netlify Free con URL HTTPS sin dominio propio; la recomendación previa de Vercel Pro queda registrada como decisión sustituida.
- Secretos: se configuraron únicamente en el panel de Netlify; `.env` y `.env*.local` están ignorados y no se registran valores en docs, logs ni PR. Netlify secret scanning obligó a recrear variables públicas como no secretas; no usar `SECRETS_SCAN_OMIT_KEYS` sin aprobación.
- Base de datos: hubo backup temporal antes de la limpieza; se aplicó `npx prisma migrate deploy`, se verificaron dos cuentas admin, tres `SiteImage` y catálogo vacío, y la limpieza final de T8 dejó catálogo y pedidos en cero.
- Resend: el destinatario admin usa la cuenta del cliente; el smoke no imprimió secretos ni PII y los logs de Netlify no mostraron error en la petición de checkout, pero la respuesta del proveedor no se confirmó en su panel.
- Verificación en T7: HTTPS y rutas correctas; los encabezados de `public/_headers` no llegaron a las respuestas de Next.js porque no se copia al publish dir `.next`, por lo que se corrigieron con `next.config.mjs` y se revalidaron en el deploy `6b087dced4fc0812f416ab7c`.

## Verificación T8 de despliegue (2026-11-26)

- Login admin verificado en la URL pública con la cuenta configurada por el cliente, sin credenciales en logs ni documentación.
- Pedido controlado creado con Interrapidísimo: stock por color descontado, enlace `wa.me` al número del negocio con pedido/entrega/total y enlace `wa.me` al cliente desde `/admin/orders/[id]`.
- Costo de envío $15.000 confirmado manualmente al marcar pagado; guía `QA-INTER-123` registrada solo para Interrapidísimo; estados pagado → en preparación → enviado → entregado verificados con foto histórica del ítem.
- Limpieza final: pedido, ítem, sesión, color, producto y marca temporales eliminados; `brand=0`, `product=0`, `color=0`, `order=0`, `orderItem=0`, `session=0`, `admin=2`, `siteImage=3`; catálogo público y `/admin/orders` vacíos.

## Hallazgos pendientes

| ID | Severidad | Hallazgo | Estado | Recomendación |
|---|---:|---|---|---|
| S-01 | Media | No hay rate limit en otros endpoints públicos | Pendiente | Evaluar en HU futura si aparece abuso. |
| S-02 | Media | Headers seguridad avanzados no auditados en código | Implementado y revalidado en T7 | `next.config.mjs` configura HSTS, `X-Content-Type-Options`, `X-Frame-Options` y `Referrer-Policy` para Next.js en Netlify; `public/_headers` queda como referencia estática; CSP se documenta si interfiere con Next.js. |
| S-03 | Baja | Limpieza de OrderRateLimitHit antiguos no automatizada | Pendiente | Job/cron futuro o limpieza periódica por fecha. |
| S-04 | Baja | Remitente verificado para correo al cliente no configurado | Pendiente operativo | Configurar `CUSTOMER_EMAIL_FROM` cuando exista dominio; mientras tanto usar WhatsApp. |
| S-05 | Crítica | Vulnerabilidades preexistentes de `next`/`postcss` detectadas por `npm audit` | Documentado | No aplicar `npm audit fix --force` sin aprobación; evaluar actualización a Next 16 en HU/PR separada. |
