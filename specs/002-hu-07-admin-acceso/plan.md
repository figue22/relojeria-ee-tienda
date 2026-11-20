# Plan 002 — HU-07: Inicio de sesión del administrador

Estado: aprobado

Spec: `specs/002-hu-07-admin-acceso/spec.md` (aprobada)

## 1. Archivos y responsabilidades

| Archivo | Responsabilidad | RF |
|---|---|---|
| `prisma/schema.prisma` (+ migración) | Extender `Admin` con estado de control de acceso: `failedLoginAttempts` (int, default 0) y `lockoutUntil` (datetime nullable) para bloqueo temporal | RF-02, RF-07 |
| `lib/auth/constants.ts` | Constantes de política: inactividad 10 min, umbral 5 intentos, bloqueo 30 min (ms) | RF-06, RF-07 |
| `lib/auth/lockout.ts` | Funciones puras de bloqueo e intentos (reciben `now` como parámetro) | RF-07 |
| `lib/auth/session-policy.ts` | Funciones puras de expiración por inactividad (reciben `now`/timestamps) | RF-06 |
| `lib/auth/access.ts` | Decisión pura de acceso a rutas/acciones admin según sesión (usable por guards y tests) | RF-04 |
| `lib/auth/password.ts` | Hash/verificación de contraseña (bcrypt) y mensajes: genérico para credenciales incorrectas, específico para bloqueo temporal y para sesión expirada | RF-02, RF-03, RF-06, RF-07 |
| `lib/auth/auth.ts` | Configuración Auth.js (Credentials), integración lockout/BD, cookie segura, estrategia de sesión con expiración por inactividad | RF-01..RF-07 |
| `app/api/auth/[...nextauth]/route.ts` | Handlers GET/POST de Auth.js | RF-01, RF-05, RF-06 |
| `middleware.ts` | Protección de `/admin/:path*` (excepto login/callbacks): sin sesión válida redirige a login (verificación server-side en edge/middleware) | RF-04 |
| `lib/auth/require-admin.ts` | Guard server-side reutilizable; si expiró redirige a login con `reason=expired` | RF-04, RF-06, RNF-02 |
| `app/admin/login/{page.tsx,LoginForm.tsx,actions.ts}` | UI de login (correo/contraseña), mensaje genérico ante credenciales incorrectas, mensaje específico ante bloqueo, mensaje informativo ante sesión expirada (`reason=expired`); usable desde 360 px | RF-01, RF-03, RF-06, RF-07, RF-08 |
| `app/admin/(panel)/layout.tsx` y `app/admin/(panel)/page.tsx` | Layout/página protegida mínima del panel con acción «Salir» | RF-04, RF-06 |
| `scripts/create-admin.mjs` (o `.ts` ejecutable con tsx/node según setup) | Crea/actualiza admin inicial desde variables de entorno (`ADMIN_EMAIL`, `ADMIN_PASSWORD`), con contraseña cifrada; sin registro público | RF-02, RF-08, RF-09 |
| `.env.example`, `README.md` | Documentar `AUTH_SECRET`, variables del admin inicial y notas de sesión/bloqueo | RF-09, RNF-01 |
| `tests/auth-lockout.test.mjs` | Pruebas de lógica pura de lockout/intentos con `node --test` | RF-07 |
| `tests/auth-session-policy.test.mjs` | Pruebas de expiración por inactividad (10 min) con `now` fijo | RF-06 |
| `tests/auth-access.test.mjs` | Prueba automática: acceso sin sesión es rechazado/denegado (guard/middleware logic extraída) | RF-04 |

## 2. Funciones puras (con `hoy`/`now` como parámetro)

En `lib/auth/lockout.ts` (RF-07):
- `isLocked(now: Date, lockoutUntil: Date | null): boolean`
- `getLockoutState(now: Date, { failedAttempts, lockoutUntil }) -> { locked: boolean, failedAttempts: number, lockoutUntil: Date | null }`
- `registerFailedAttempt(now: Date, state, { threshold=5, lockoutMs=30*60*1000 }) -> { failedAttempts, lockoutUntil }` (al llegar a 5 fija lockout 30 min desde `now`)
- `registerSuccessfulAttempt() -> { failedAttempts: 0, lockoutUntil: null }`

En `lib/auth/session-policy.ts` (RF-06):
- `isSessionExpiredByInactivity(now: Date, lastActivityAt: Date, inactivityMs=10*60*1000): boolean`
- `nextActivityTimestamp(now: Date): Date` (para actualizar actividad; decisión de refresco probada con `now`)

En `lib/auth/access.ts` (RF-04):
- `canAccessAdmin(session: unknown, now: Date, policy): { allowed: boolean, reason: 'no-session'|'expired'|'ok' }` o equivalente que permita a UI/middleware/guards decidir redirect/403 de forma uniforme y testeable.

## 3. Algoritmo en pseudocódigo

**Inicio de sesión (RF-01, RF-03, RF-07):**
1. Recibir `email`, `password`, `now`.
2. Buscar admin por email; si `isLocked(now, admin.lockoutUntil)` -> rechazar con mensaje específico de cuenta bloqueada temporalmente.
3. Si no existe admin o contraseña no coincide -> `registerFailedAttempt(now, state)` y persistir; responder mensaje genérico (sin indicar cuál dato falló). Si tras el intento el estado queda bloqueado para un admin conocido, responder mensaje específico de bloqueo.
4. Si coincide -> `registerSuccessfulAttempt()` persistir, crear sesión con cookie segura y registrar actividad.

**Protección de admin (RF-04, RF-06):**
1. Para cada request/acción a `/admin` (excepto `/admin/login` y callbacks auth): obtener sesión.
2. Si no hay sesión -> denegar y redirigir a login. Si `isSessionExpiredByInactivity(now, lastActivity)` -> denegar, redirigir a login con `reason=expired` y mostrar mensaje de sesión expirada por inactividad.
3. Si válida -> permitir y actualizar marca de actividad (según estrategia).

**Cierre de sesión (RF-06):** acción «Salir» invalida sesión/cookie y redirige a login.

**Creación admin inicial (RF-09):** leer `ADMIN_EMAIL`/`ADMIN_PASSWORD` de entorno, validar presencia, hashear y upsert `Admin`.

## 4. Interfaz

- Ruta pública de acceso: `/admin/login` (formulario correo/contraseña, mensajes en español, error genérico).
- Área protegida: `/admin` (panel mínimo placeholder con «Salir») y subrutas; todas exigen sesión válida.
- Script CLI: `node scripts/create-admin.mjs` (o comando npm equivalente documentado) usando `.env`.
- No se expone registro público ni endpoints de alta de administradores.

## 5. Decisiones justificadas

| Decisión | Alternativa descartada | Justificación (RF) |
|---|---|---|
| **Auth.js (NextAuth) con provider Credentials** | Implementar auth/sesiones totalmente a medida | Stack aprobado (constitución); cookies seguras y manejo de sesión probados; reduce riesgo (RF-01,05). |
| **Control de intentos/bloqueo en BD (`Admin.failedLoginAttempts`, `lockoutUntil`) evaluado con funciones puras (`now`)** | Contador solo en memoria o cookie | Persistente entre reinicios/instancias, verificable en servidor y testeable con `node --test` (RF-07, RNF-02). |
| **Expiración por inactividad 10 min mediante política explícita (maxAge/actualización de actividad o sesión con marca de última actividad)** | Solo `maxAge` fijo sin considerar inactividad real | Cumple criterio exacto de 10 min de inactividad (RF-06); se implementará con la estrategia que Auth.js permita de forma verificable en servidor. |
| **Doble protección: `middleware.ts` + guard server-side en layouts/acciones** | Solo middleware o solo ocultar UI | Defensa en profundidad y verificación en servidor exigida (RF-04, RNF-02); middleware da redirect temprano, guards protegen acciones. |
| **bcrypt (bcryptjs) para hash/verificación** | Texto plano o hash reversible | Requisito de contraseña cifrada/hash nunca en texto plano (RF-02); librería estándar. Alternativa argon2 válida pero añade dependencia nativa; bcryptjs es suficiente para MVP. |
| **Mensajes según causa (ajuste acordado):** credenciales incorrectas genéricas; bloqueo temporal y expiración por inactividad con mensajes específicos | Mensaje único genérico para todo / mensajes que distingan correo vs contraseña | Mantiene RF-03 (no revelar cuál credencial falló) y mejora claridad para bloqueo/expiración solicitada por el usuario. |

## 6. Estrategia de tests con `node --test`

| Prueba | Archivo | Cubre |
|---|---|---|
| `isLocked`/`registerFailedAttempt` llega a 5 intentos y fija `lockoutUntil` = now+30m; tras 30m no bloquea; éxito resetea | `tests/auth-lockout.test.mjs` | RF-07 |
| `isSessionExpiredByInactivity` con umbral 10 min (límites exactos) usando `now` fijo | `tests/auth-session-policy.test.mjs` | RF-06 |
| `canAccessAdmin`/guard rechaza sin sesión y acepta con sesión válida (decisión server-side extraída) | `tests/auth-access.test.mjs` | RF-04 (criterio: acceso sin sesión rechazado) |
| Mensajes: credenciales incorrectas genérico (sin indicar campo) y mensajes informativos para bloqueo/expiración | `tests/auth-password.test.mjs` | RF-03, RF-06, RF-07 (mensajería) |

- Ejecutar: `npm.cmd test` (`node --experimental-strip-types --test`). UI/responsive/cookie real y flujos completos (login, logout, bloqueo 30 min, expiración por inactividad 10 min y rechazo sin sesión en 360 px) se verifican manualmente en entorno de pruebas (DoD); no automatizables con `node --test` puro.
- Las pruebas usan valores `now` fijos para determinismo.

## 7. Orden sugerido de implementación (para tareas posteriores)
1. Dependencias Auth.js/bcrypt + esquema/migración Admin + `.env.example`.
2. Lógica pura (`constants`, `lockout`, `session-policy`, `access`) y tests en verde.
3. Hash/password helpers y script de creación de admin.
4. Config Auth.js, route handler, middleware y guards server-side.
5. UI login/panel mínimo y logout, verificación manual responsive y documentación.
