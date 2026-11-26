# Plan — Spec 021 (HU-28 despliegue)

Estado: aprobado; T4 corregida; T7 en curso

## Archivos y responsabilidades

- `specs/021-hu28-despliegue/spec.md`: alcance aprobado, decisiones y criterios de finalización (RF-01 a RF-10).
- `specs/021-hu28-despliegue/plan.md`: secuencia operativa, variables, decisiones y verificación (RF-01, RF-03, RF-04, RF-06, RF-09).
- `specs/021-hu28-despliegue/tasks.md`: tareas dependientes y verificables (RF-01 a RF-10).
- `.env.example`: documenta variables de producción sin valores reales; incluye `NEXT_PUBLIC_BASE_URL`, `NEXTAUTH_URL` y `ADMIN_NAME` opcional (RF-03, RNF-02).
- `README.md`: sección de despliegue Netlify Free, URL HTTPS sin dominio propio, variables, migraciones, smoke test y rollback (RF-01, RF-02, RF-09).
- `AGENTS.md`, `MEMORY.md`, `docs/constitution.md`: estado vigente y decisión de hosting (RF-09, RNF-07).
- `docs/seguridad.md`: checklist de secretos, HTTPS, headers, dependencias y backup de BD aplicado al despliegue real (RNF-02, RNF-04).
- `docs/plan-de-pruebas.md`: registro de CI, smoke test y URL verificada (RF-10, RNF-03).
- `next.config.mjs`: encabezados HTTP mínimos compatibles con Next.js y Cloudinary para el publish dir `.next` de Netlify: HSTS, `X-Content-Type-Options`, `X-Frame-Options` y `Referrer-Policy` (RNF-04). CSP queda documentado como pendiente no bloqueante si su configuración afecta scripts de Next.js.
- `public/_headers`: referencia de encabezados para archivos estáticos servidos directamente por Netlify; no es la fuente válida para rutas SSR de Next.js en Runtime v5.
- Sin `netlify.toml` ni `vercel.json`: la plataforma detecta Next.js y la configuración de build se hace en el panel de Netlify.

## Funciones puras

No se agregan funciones puras de negocio. La spec cubre configuración y verificación operativa; reutiliza la lógica existente de pedidos, stock, WhatsApp, correo y autenticación.

## Algoritmo (pseudocódigo)

```text
ANTES_DE_PUBLICAR:
  confirmar spec/plan/tasks aprobados
  ejecutar lint, build y suite completa de pruebas
  ejecutar auditoría de dependencias y registrar hallazgos
  revisar checklist de seguridad y encabezados aplicables

CONFIGURAR_ENTORNO:
  crear o seleccionar sitio de Netlify conectado al repositorio oficial
  configurar rama de producción main
  cargar variables de entorno sin versionarlas
  verificar que DATABASE_URL apunta a la BD de producción prevista
  verificar que ADMIN_NOTIFICATION_EMAIL usa la cuenta Resend del cliente
  verificar que NEXT_PUBLIC_WHATSAPP_NUMBER y NEXT_PUBLIC_BASE_URL estén listas antes del build

BASE_DE_DATOS:
  ejecutar npx prisma migrate deploy contra la BD de producción
  verificar que no hay migraciones pendientes
  verificar que existen exactamente dos cuentas admin y tres SiteImage
  no ejecutar seed ni cargar catálogo de prueba

DESPLEGAR:
  publicar desde main usando build de Next.js detectado por Netlify
  esperar deploy en verde
  verificar URL HTTPS pública sin dominio propio

SMOKE_TEST:
  verificar /, /productos, /quienes-somos, /legales y /admin/login
  crear una marca/producto/color temporal con stock controlado
  completar checkout de prueba y verificar pedido guardado, stock descontado y enlace wa.me
  verificar acceso admin y rutas de productos, marcas y pedidos
  verificar recepción del avisos admin por Resend si el proveedor responde
  eliminar pedido, ítems, color, producto y marca de prueba
  dejar catálogo vacío, dos admins y tres SiteImage

CIERRE:
  registrar URL real, fecha y resultado del smoke test
  actualizar README, AGENTS, MEMORY y docs
  abrir PR con cambios y mergear a main
```

## Interfaz y variables

- Variables obligatorias en Netlify: `DATABASE_URL`, `AUTH_SECRET`, `NEXT_PUBLIC_WHATSAPP_NUMBER`, `PAYMENT_TIMEOUT_HOURS`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `RESEND_API_KEY`, `ADMIN_NOTIFICATION_EMAIL`, `NEXT_PUBLIC_BASE_URL`, `NEXTAUTH_URL`.
- Variables opcionales: `CUSTOMER_EMAIL_FROM`, `RATE_LIMIT_HASH_SECRET`, `ADMIN_NAME`.
- No configurar `ADMIN_EMAIL`/`ADMIN_PASSWORD` en Netlify: solo se usan con `npm run admin:create` en local.
- `NEXT_PUBLIC_*` se incorpora durante el build; cambiarla requiere nuevo deploy.
- Comandos de verificación local: `npm.cmd run lint`, `npm.cmd run build`, `npm.cmd test`, `npm.cmd audit --omit=dev --audit-level=moderate`, `npx.cmd prisma migrate status`, `npx.cmd prisma migrate deploy`.
- URL pública: la asignada por Netlify; se documenta al final sin dominio propio.

## Decisiones técnicas

- **Netlify Free** elegido por el cliente; se descarta Vercel Pro aunque era la recomendación original. Motivo: decisión operativa del cliente. Riesgo: límites del plan gratuito y condición de uso comercial deben quedar documentados; un cambio de plan se decide con el cliente.
- **Sin dominio propio**: se usa la URL HTTPS de Netlify; se descarta comprar/configurar dominio porque queda como mejora futura.
- **Sin archivos de configuración de plataforma**: se descarta `netlify.toml`/`vercel.json` porque la detección automática de Next.js evita duplicar configuración.
- **Migraciones explícitas antes del primer deploy**: se descarta ejecutar `prisma migrate deploy` en cada build para no acoplar el build de Netlify a escrituras en BD y para poder verificar la conexión antes de publicar.
- **Sin seed en producción**: la BD de trabajo fue limpiada para que el cliente cargue su catálogo; se descarta poblar datos de ejemplo.
- **Dos cuentas admin y tres `SiteImage` conservadas**: se verifica antes de publicar; no se crea ni borra ninguna cuenta en el despliegue.
- **Resend ya configurado por el cliente**: se descarta volver al remitente de prueba; se verifica el destinatario sin imprimir secretos.
- **Headers mínimos**: se agregan solo encabezados compatibles; CSP queda documentado si interfere con Next.js, porque no puede bloquear la salida del MVP.
- **Smoke test con datos controlados y limpieza posterior**: se descarta dejar un producto/pedido de prueba en producción porque el cliente debe empezar con catálogo limpio.

## Estrategia de verificación

- Automatizada: lint, build, suite completa de pruebas y CI sin omitidas antes del deploy.
- Dependencias: auditoría de producción con hallazgos documentados; no aplicar `audit fix --force` sin aprobación.
- Seguridad: secretos solo en Netlify, HTTPS, headers mínimos y checklist de `docs/seguridad.md`.
- Base de datos: `migrate status` sin pendientes, conteo de admins/site images y catálogo vacío.
- Funcional: rutas públicas, `/admin/login`, login con cuenta existente, creación/consulta de pedido de prueba con enlace `wa.me`, aviso admin best-effort y limpieza final.
- Responsive: comprobación visual 360 px y 1280 px sobre la URL pública.
- Evidencia: URL, fecha, resultado de cada comprobación y cualquier pendiente no bloqueante en `docs/plan-de-pruebas.md`.

## Cobertura de RF

- RF-01, RF-02: sitio Netlify HTTPS sin dominio propio.
- RF-03: BD de producción, migraciones y verificación previa.
- RF-04: rutas públicas y responsive.
- RF-05: pedido controlado con stock y WhatsApp.
- RF-06: login admin y rutas del panel.
- RF-07: aviso admin con cuenta Resend del cliente, best-effort.
- RF-08: textos legales aprobados sin cambios.
- RF-09: documentación de Netlify Free frente a Vercel Pro.
- RF-10: smoke test y evidencia.

## Riesgos

- Netlify Free agota créditos o cambia condiciones: documentar límite y decidir cambio de plan con el cliente.
- `DATABASE_URL` apunta a una BD distinta de la limpiada: verificar conteos antes de publicar y corregir.
- Netlify no detecta correctamente Next.js: revisar build en panel antes de marcar publicación exitosa.
- Headers o variables incorrectas rompen imágenes/cookies: verificar Cloudinary, login y cookie de confirmación en la URL pública.
- Cloudinary o Resend fallan: documentar como no bloqueante para rutas críticas; WhatsApp sigue siendo canal operativo.
