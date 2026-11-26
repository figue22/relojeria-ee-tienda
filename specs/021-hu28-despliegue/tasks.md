# Tareas — Spec 021 (HU-28 despliegue)

Estado: aprobado; T4 corregida; T5 y T6 completadas; T7 en curso

- [x] **T1. Base SDD y rama de trabajo.** RF-01 a RF-10
  - Hecho cuando: `spec.md`, `plan.md` y `tasks.md` existen en `specs/021-hu28-despliegue/`, están aprobados y la rama `feat/sprint-7-hu28-despliegue` nace de `main`.

- [x] **T2. Variables y documentación previa.** RF-02, RF-03, RF-09, RNF-02, RNF-07
  - Hecho cuando: `.env.example` incluye `NEXT_PUBLIC_BASE_URL`, `NEXTAUTH_URL` y `ADMIN_NAME` opcional sin valores reales; `README.md`, `AGENTS.md`, `docs/constitution.md` y `MEMORY.md` reflejan Netlify Free, URL HTTPS sin dominio propio, legal aprobada y Resend del cliente.

- [x] **T3. Gates de calidad y seguridad.** RF-10, RNF-03, RNF-04
  - Hecho cuando: lint, build, suite completa de pruebas y CI están en verde sin omitidas; se registra `npm audit --omit=dev --audit-level=moderate`; `docs/seguridad.md` y `docs/plan-de-pruebas.md` incluyen secretos en Netlify, HTTPS, headers, backup de BD y hallazgos no bloqueantes.

- [x] **T4. Encabezados HTTP compatibles.** RNF-04
  - Hecho cuando: `next.config.mjs` publica HSTS, `X-Content-Type-Options`, `X-Frame-Options` y `Referrer-Policy` en las respuestas de Next.js en Netlify sin bloquear imágenes de Cloudinary ni sesiones; `public/_headers` queda como referencia estática; CSP queda documentado como pendiente no bloqueante si interfiere con Next.js. Se revalida en T7 sobre la URL real.

- [x] **T5. Sitio y variables de Netlify.** RF-01, RF-02, RNF-02
  - Hecho cuando: con acceso a la cuenta del usuario, el sitio de Netlify está conectado al repositorio oficial, usa la rama `main` y tiene todas las variables obligatorias/opcionales cargadas; ningún secreto aparece en el repo, logs o documentación.

- [x] **T6. Base de datos de producción.** RF-03
  - Hecho cuando: `DATABASE_URL` apunta a la BD prevista, `npx prisma migrate status` no reporta pendientes, `npx prisma migrate deploy` se ejecutó si hacía falta, y la BD tiene dos cuentas admin, tres `SiteImage` y catálogo vacío sin seed.

- [ ] **T7. Despliegue y HTTPS.** RF-01, RF-02, RF-10, RNF-01, RNF-05
  - Hecho cuando: Netlify publica desde `main` con build en verde; la URL pública responde por HTTPS sin dominio propio; `/`, `/productos`, `/quienes-somos`, `/legales` y `/admin/login` cargan sin errores y se revisan a 360 px y 1280 px.

- [ ] **T8. Smoke test funcional y limpieza.** RF-05, RF-06, RF-07, RF-08, RF-10
  - Hecho cuando: con datos controlados se crea pedido, se descuenta stock, se genera enlace `wa.me`, se verifica login admin y rutas de productos/marcas/pedidos, se confirma aviso Resend si el proveedor responde, se revisan textos legales aprobados y se eliminan pedido, ítems, color, producto y marca de prueba dejando catálogo vacío.

- [ ] **T9. Cierre documental y PR.** RF-09, RNF-07
  - Hecho cuando: `docs/plan-de-pruebas.md` registra URL real, fecha, resultados y pendientes; `README.md`, `AGENTS.md` y `MEMORY.md` quedan actualizados con el despliegue real; el PR incluye solo archivos de la spec y documentación, excluye `opencode.json`, `Docs_Proyecto/Planeacion/imagenes/` y secretos, y se mergea a `main`.

## Orden de dependencia

T1 → T2 → T3 → T4 → T5 → T6 → T7 → T8 → T9

T5 y T6 pueden ejecutarse en paralelo solo después de T4 y con la URL de Netlify ya creada. T8 requiere T7 en verde.
