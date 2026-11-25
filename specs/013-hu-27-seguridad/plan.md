# Plan 013 — HU-27: Revisión de seguridad antes de publicar

Estado: aprobado e implementado (PR #45 mergeado)

## 1) Resumen técnico

Implementar HU-27 con alcance MVP: crear docs/seguridad.md (checklist con evidencia), verificar/cerrar cobertura de controles existentes (accesos admin, validaciones checkout/subida, secretos, logs) e implementar rate limit activo de **5 pedidos/hora por IP** en creación de pedido. El límite se aplica en server action antes de cualquier efecto persistente de negocio.

## 2) Archivos y responsabilidades

| Archivo | Responsabilidad | RF/RNF |
|---|---|---|
| specs/013-hu-27-seguridad/spec.md | Contrato aprobado. | - |
| specs/013-hu-27-seguridad/plan.md | Decisiones técnicas. | - |
| specs/013-hu-27-seguridad/tasks.md | Tareas verificables. | - |
| docs/seguridad.md | Checklist HU-27: controles, evidencia, estado, hallazgos, detalle rate limit. | RF-01,02,03,04,05,06,07, RNF-05 |
| prisma/schema.prisma | Modelo OrderRateLimitHit para ventana de control. | RF-03, RNF-02,03,04 |
| prisma/migrations/*_hu27_order_rate_limit/* | Migración DB. | RF-03 |
| lib/security/rate-limit.ts | Helpers puros/testables: extracción IP, hash no reversible, evaluación de ventana, constantes. | RF-03,08, RNF-02,03 |
| lib/orders/order-rate-limit.ts | Persistencia/consulta rate limit con Prisma + advisory lock transaccional. | RF-03,08, RNF-03,04 |
| pp/actions/order.ts | Obtiene IP (headers()), aplica rate limit antes de validar/crear pedido; devuelve error claro. | RF-03,08, RNF-03 |
| lib/email/admin-order-backup.ts | Revisar log existente: mantener sin PII sensible; confirmar que no expone datos innecesarios. | RF-07 |
| .env.example | Documentar variable de sal/hash si se agrega (sin valor real). | RF-06, RNF-02 |
| 	ests/order-rate-limit.test.mjs | Pruebas integración: 5 permitidos, 6º rechazado, sin pedido/stock/correo. | RF-03,08, RNF-06 |
| 	ests/security-checklist.test.mjs (opcional ligero) | Verifica existencia/secciones mínimas de docs/seguridad.md. | RF-01 |
| README.md, MEMORY.md, AGENTS.md | Alinear estado/decisiones; AGENTS solo si regla permanente nueva. | DoD |

## 3) Modelo de datos

`prisma
model OrderRateLimitHit {
  id        String   @id @default(cuid())
  keyHash   String
  createdAt DateTime @default(now())

  @@index([keyHash, createdAt])
}
`

- keyHash: HMAC-SHA256 de IP normalizada con secreto de servidor (RATE_LIMIT_HASH_SECRET o fallback AUTH_SECRET). No se guarda IP en texto plano. [RNF-02]
- createdAt: momento del intento aceptado para conteo. [RF-03]

## 4) Funciones puras / dominio (lib/security/rate-limit.ts)

`	s
export const ORDER_RATE_LIMIT_MAX = 5;
export const ORDER_RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;

export function getClientIp(headers: Headers): string | null
// Prioridad: x-forwarded-for primer valor válido, luego x-real-ip. Trim. Rechaza vacío.

export function hashRateLimitKey(ip: string, secret: string): string
// HMAC-SHA256 hex; lanza/retorna null si secret vacío? mejor retornar null para política conservadora.

export function getRateLimitWindowStart(now: Date, windowMs?: number): Date

export type RateLimitDecision = { allowed: boolean; remaining: number; retryAfterSeconds?: number };
export function evaluateRateLimitCount(countInWindow: number, max?: number): RateLimitDecision
`


ow se inyecta en funciones de persistencia para testabilidad.

## 5) Algoritmo de aplicación (lib/orders/order-rate-limit.ts)

`	s
export async function consumeOrderRateLimit(db, params: { ip: string | null; now: Date; secret: string; max?; windowMs? }): Promise<RateLimitDecision>
`

1. Si ip es null:
   - si process.env.NODE_ENV === "production": usar key hash de "unknown" (conservador, documentado) **o** rechazar? Mejor: aplicar bucket "unknown" solo con log interno no sensible; documentar riesgo. *Decisión*: en prod sin IP, aplicar límite sobre clave derivada constante unknown para no abrir bypass; en dev/test sin IP permitir para no bloquear local.
2. Calcular keyHash = hashRateLimitKey(ipOrUnknown, secret).
3. windowStart = now - windowMs.
4. En transacción Prisma:
   - SELECT pg_advisory_xact_lock(hashtext()) con keyHash para serializar por clave.
   - count = count hits where keyHash and createdAt >= windowStart.
   - Si count >= max: calcular etryAfterSeconds desde hit más antiguo dentro de ventana; retornar {allowed:false,...}.
   - Si count < max: crear hit {keyHash, createdAt: now}; retornar {allowed:true, remaining:max-count-1}.
5. No borrar hits en caliente (opcional cleanup futuro); índice mantiene consulta acotada.

**Punto de integración** (pp/actions/order.ts): después de obtener input/cart, antes de validación/creación:
`	s
const ip = getClientIp(headers());
const limit = await consumeOrderRateLimit(prisma, { ip, now: new Date(), secret: process.env.RATE_LIMIT_HASH_SECRET ?? process.env.AUTH_SECRET ?? "" });
if (!limit.allowed) return { ok:false, kind:"rate_limited", message:"Has alcanzado el límite de pedidos por hora. Intenta más tarde." };
`
Esto garantiza RF-08: no validación pesada innecesaria, no pedido, no stock, no correo. (Validación barata podría ir antes; pero aplicar antes de createOrderFromCart es suficiente y cumple RF-08; mejor antes de todo efecto externo.)

## 6) Decisiones

| Decisión | Justificación | Alternativa descartada |
|---|---|---|
| Rate limit en BD con Prisma + advisory lock | Compatible Vercel/serverless, sin servicio externo, atómico por clave. | Memoria en proceso (no confiable serverless); Upstash/Redis (dependencia/servicio nuevo, fuera MVP). |
| Ventana rodante por conteo de hits en 60 min | Cumple spec literal. | Ventana fija por bucket (más simple pero permite ráfaga en borde). |
| Hash HMAC-SHA256 con secreto servidor | No guarda IP texto plano; no reversible sin secreto. | SHA simple (vulnerable a rainbow tables); IP cifrada reversible (innecesario). |
| Aplicar antes de crear pedido y antes de correo | Cumple RF-03/08. | Aplicar después de validar (riesgo bypass por requests inválidos si se contaran distinto; definimos contar intento de submit). |
| Contar intento al recibir submit válido para rate-limit check, registrar solo si permitido | Evita llenar tabla con rechazos; 6º no crea hit extra pero sí rechaza. | Contar todos los intentos (más estricto, más escritura). |
| Sin IP en prod: bucket desconocido conservador; dev: bypass | Evita bloqueo local y evita bypass en prod. | Rechazar siempre sin IP (rompe algunos entornos); permitir siempre (bypass). |

## 7) Seguridad y privacidad

- No loguear IP ni keyHash. [RNF-02]
- Mensaje al usuario genérico/claro, sin detalles internos. [RF-03]
- Secretos solo env vars; .env.example actualizado sin valor. [RF-06]
- Checklist evidencia que no se almacenan datos de tarjeta. [RF-01]

## 8) Estrategia de pruebas

- 	ests/order-rate-limit.test.mjs (integración, DB real como otros tests): crea contexto limpio por keyHash única; verifica permite 5, rechaza 6º, retryAfter > 0; verifica no crea pedido/stock no cambia cuando se integra por función de consumo. [RF-03,08]
- 	ests/order-rate-limit.unit.test.mjs: getClientIp, hashRateLimitKey determinista/no reversible simple, evaluateRateLimitCount, ventana. [RNF-06]
- Reusar suites existentes: 
pm.cmd test completo. [DoD]
- Manual/evidencia: revisar docs/seguridad.md cubre RF-01..07.

## 9) Riesgos

- Migración nueva en entorno compartido: coordinar prisma migrate dev/deploy.
- NAT compartido: falsos positivos; mensaje claro y límite razonable (5/h).
- Header IP spoofing: en Vercel confiar en headers de plataforma; documentar supuesto.
- Tabla crece: bajo volumen MVP; cleanup futuro documentado.

## 10) Criterios de aceptación del plan

- Cubre RF-01..08 y RNF-01..06.
- Sin dependencias nuevas.
- Define política IP faltante y privacidad.
- Pruebas automatizadas previstas para rate limit y regresión.
