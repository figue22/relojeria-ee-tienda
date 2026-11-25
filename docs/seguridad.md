# Checklist de seguridad (HU-27)

Estado: revisión MVP previa a publicación  
Fecha: 2026-11-25  
Alcance: accesos, validaciones, secretos, límites de subida, rate limit de pedidos, privacidad/logs y configuración.

## Resumen

| Control | Estado | Evidencia | Hallazgos / acción |
|---|---|---|---|
| Accesos admin server-side | Cumple | middleware.ts, lib/auth/require-admin.ts, acciones pp/admin/(panel)/**/actions.ts usan equireAdmin() | Middleware es primera barrera; la autorización real vive en servidor. |
| Validación checkout en servidor | Cumple | lib/checkout/validation.ts, pp/actions/order.ts | Rechaza datos inválidos antes de crear pedido. |
| Rate limit creación de pedidos | Cumple | lib/security/rate-limit.ts, lib/orders/order-rate-limit.ts, pp/actions/order.ts, prisma/schema.prisma (OrderRateLimitHit) | 5 pedidos/hora/IP, ventana rodante 60 min, hash HMAC no reversible, sin IP en texto plano. |
| Límites de subida de imágenes | Cumple | lib/admin/product-image.ts, lib/storage/images.ts, pp/admin/(panel)/products/actions.ts | JPG/PNG/WebP, máx 5 MB, validado en servidor. |
| Secretos y configuración | Cumple | .env.example, .gitignore ignora .env*, no secretos hardcodeados en código revisado | Mantener secretos solo en entorno/Vercel. |
| Datos de pago | Cumple (MVP) | Spec/README/AGENTS: sin pasarela; no se solicitan datos de tarjeta | No almacenar ni registrar datos de tarjeta/cuenta. |
| Logs y PII | Cumple con observación | lib/email/admin-order-backup.ts loguea orderId y status en warning | No loguear PII/secrets/tokens; evitar payloads completos. |
| Dependencias/config despliegue | Pendiente operativo | package.json, CI/lint/build/test | Ejecutar auditoría de dependencias y revisar headers/CSP/HSTS antes de producción final. |

## 1) Accesos admin

- **Middleware**: middleware.ts redirige /admin/* sin cookie de sesión a /admin/login?callbackUrl=....
- **Server-side guard**: lib/auth/require-admin.ts exige sesión válida con uth() y canAccessAdmin; redirige a login/expired.
- **Acciones admin**: pp/admin/(panel)/products/actions.ts, rands/actions.ts, orders/actions.ts invocan equireAdmin() antes de mutar.
- **Login**: Auth.js Credentials, lockout por intentos fallidos, mensaje genérico ante credenciales inválidas (lib/auth/*).
- **Hallazgo**: cobertura correcta por patrón; mantener regla: toda nueva acción/ruta admin debe llamar equireAdmin().

## 2) Validaciones de entrada

- **Checkout**: alidateCheckoutInput valida campos requeridos, teléfono, email opcional, método/ciudad de entrega y longitudes.
- **Pedido**: createOrderFromCart recalcula precios/totales desde BD y valida stock en servidor.
- **Productos admin**: alidateProductInput, alidateColorEntries, alidateProductImage en server actions.
- **Hallazgo**: no se detectó bypass server-side en flujos revisados.

## 3) Secretos

- .env.example contiene nombres de variables, sin valores sensibles reales.
- .gitignore ignora .env, .env*.local, .env.*.local.
- No se deben commitear credenciales Cloudinary/Resend/Auth/DB.
- **Nuevo**: RATE_LIMIT_HASH_SECRET opcional (si no existe usa AUTH_SECRET); agregar a .env.example.

## 4) Límites de subida

- alidateProductImage: acepta image/jpeg, image/png, image/webp; rechaza faltante cuando required, tipo inválido, tamaño inválido y > 5 MB.
- uploadProductImage solo se ejecuta tras validación y usa credenciales Cloudinary desde env.

## 5) Rate limit de pedidos (implementado)

- **Objetivo**: mitigar abuso de creación de pedidos (HU-27/AGENTS).
- **Regla**: máximo 5 pedidos por IP en ventana rodante de 60 minutos.
- **Aplicación**: pp/actions/order.ts llama consumeOrderRateLimit antes de validar/crear pedido; si excede, responde ate_limited con mensaje claro y no ejecuta creación de pedido, descuento de stock ni correo de respaldo.
- **Persistencia**: tabla OrderRateLimitHit (keyHash, createdAt, índice compuesto). No almacena IP en texto plano.
- **Privacidad**: keyHash = HMAC-SHA256(ip, RATE_LIMIT_HASH_SECRET || AUTH_SECRET).
- **IP ausente**: en producción usa clave conservadora unknown; en desarrollo/test omite para no bloquear local. Documentado en código.
- **Riesgo aceptado MVP**: NAT compartido puede generar falsos positivos; sin CAPTCHA/WAF externo.

## 6) Datos personales y pagos

- La tienda no recibe ni almacena datos de tarjetas/cuentas bancarias.
- PII de pedidos se usa para operación/admin; evitar exponerla en logs o respuestas públicas.
- Confirmación pública usa sesión opaca HttpOnly (spec 010), no token en URL.

## 7) Logs y monitoreo

- Revisado: sendAdminOrderBackupEmail registra warning con orderId y status/fallo, sin cuerpo de correo ni PII.
- Regla: no usar console.* con secretos, tokens, credenciales, payloads completos de checkout o datos de tarjeta.

## 8) Dependencias y configuración

- Ejecutar 
pm.cmd run lint, 
pm.cmd run build, 
pm.cmd test antes de PR.
- Pendiente recomendado antes de salida real: 
pm audit/revisión dependencias, política de headers (CSP/HSTS) en Vercel, rotación de secretos, verificación HTTPS y backups DB.

## Hallazgos pendientes

| ID | Severidad | Hallazgo | Estado | Recomendación |
|---|---:|---|---|---|
| S-01 | Media | No hay rate limit en otros endpoints públicos | Pendiente | Evaluar en HU futura si aparece abuso. |
| S-02 | Media | Headers seguridad avanzados no auditados en código | Pendiente | Configurar CSP/HSTS/Referrer-Policy en despliegue. |
| S-03 | Baja | Limpieza de OrderRateLimitHit antiguos no automatizada | Pendiente | Job/cron futuro o limpieza periódica por fecha. |
