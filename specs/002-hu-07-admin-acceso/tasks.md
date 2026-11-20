# Tareas 002 — HU-07: Inicio de sesión del administrador

Estado: en progreso

Spec: `specs/002-hu-07-admin-acceso/spec.md` · Plan: `specs/002-hu-07-admin-acceso/plan.md`

- [x] **T1. Preparar dependencias, variables de entorno y migración de control de acceso.** RF-02, RF-07, RF-09, RNF-01
  - Hecho cuando: dependencias de autenticación y hash de contraseñas están instaladas; `.env.example` documenta `AUTH_SECRET`, `ADMIN_EMAIL` y `ADMIN_PASSWORD`; `prisma/schema.prisma` y la migración agregan a `Admin` control de intentos fallidos y `lockoutUntil`, aplicables sin errores.

- [x] **T2. Implementar lógica pura de bloqueo de intentos con pruebas.** RF-07
  - Hecho cuando: `lib/auth/constants.ts` y `lib/auth/lockout.ts` implementan umbral de 5 intentos y bloqueo de 30 minutos con `now` inyectable (registro de fallo, éxito y estado de bloqueo), y `tests/auth-lockout.test.mjs` pasa con `node --test`.

- [x] **T3. Implementar lógica pura de expiración por inactividad con prueba.** RF-06
  - Hecho cuando: `lib/auth/session-policy.ts` determina expiración tras 10 minutos de inactividad con `now` inyectable y `tests/auth-session-policy.test.mjs` pasa con `node --test` (incluye casos límite).

- [x] **T4. Implementar control de acceso sin sesión con prueba automática.** RF-04, RNF-02
  - Hecho cuando: `lib/auth/access.ts` (y helper de guard si aplica) deniega el acceso sin sesión válida de forma verificable en servidor, y `tests/auth-access.test.mjs` pasa con `node --test` verificando que el acceso sin sesión es rechazado.

- [x] **T5. Implementar hash/verificación de contraseña y script de creación de administrador inicial.** RF-02, RF-08, RF-09, RNF-01
  - Hecho cuando: existen utilidades para cifrar/verificar contraseñas sin exponerlas en texto plano y un script/comando documentado crea o actualiza el administrador inicial desde `ADMIN_EMAIL` y `ADMIN_PASSWORD` de entorno, sin registro público.

- [x] **T6. Configurar autenticación, sesión segura y expiración por inactividad.** RF-01, RF-02, RF-03, RF-05, RF-06, RF-08
  - Hecho cuando: Auth.js (Credentials) valida correo/contraseña con mensaje genérico ante credenciales incorrectas, establece sesión mediante cookie con atributos de seguridad, aplica expiración por inactividad de 10 minutos mostrando mensaje de sesión expirada y no ofrece registro público.

- [x] **T7. Integrar bloqueo temporal por intentos fallidos en el inicio de sesión.** RF-03, RF-07
  - Hecho cuando: 5 intentos fallidos consecutivos activan un bloqueo temporal de 30 minutos persistido, los intentos durante el bloqueo muestran mensaje específico de cuenta bloqueada (sin revelar qué credencial falló) y un inicio de sesión exitoso reinicia el contador.

- [x] **T8. Proteger rutas/acciones de administración y crear UI de login y panel con cierre de sesión.** RF-01, RF-03, RF-04, RF-06, RF-08, RNF-02
  - Hecho cuando: `middleware.ts` y/o guards server-side impiden acceso a rutas y acciones `/admin` sin sesión válida (redirigen al login, excepto login/callbacks), `/admin/login` y un panel `/admin` mínimo con «Salir» funcionan y son usables desde 360 px.

- [x] **T9. Documentar y verificar la implementación.** DoD, RNF-01
  - Hecho cuando: `README.md` y `.env.example` documentan configuración y uso (login, script de admin, sesión/bloqueo/mensajes), `npm run lint`, `npm run build` y `npm test` pasan, y se verifica manualmente rechazo sin sesión, credenciales incorrectas (genérico), expiración por inactividad (10 min) y bloqueo tras 5 intentos (30 min, mensaje específico) en vista móvil/escritorio. Verificación manual completada por el usuario.
