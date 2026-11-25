# Plan 015 — HU-26: Pruebas automáticas de flujos críticos

Estado: aprobado

## 1) Resumen técnico

Aprovechar la suite actual de `node --test` sin agregar dependencias. La integración continua ejecutará lint, compilación y pruebas con una instancia PostgreSQL temporal: aplicará migraciones con `prisma migrate deploy` y correrá la suite completa de forma serial para evitar carreras sobre la base de datos compartida. La documentación consolidará el inventario de flujos críticos y los comandos de ejecución. Solo se agregarán pruebas para los vacíos concretos detectados en carrito, pedido y stock por color, sin cambiar reglas de negocio.

## 2) Archivos y responsabilidades

| Archivo | Responsabilidad | RF/RNF |
|---|---|---|
| `.github/workflows/ci.yml` | Servicio PostgreSQL temporal, Node 24, `prisma migrate deploy`, lint, build y `npm test`. | RF-04–06, RF-09, RNF-01 |
| `package.json` | Script `test` serial mediante `--test-concurrency=1`. | RF-04, RF-06, RNF-01 |
| `tests/order-rate-limit.integration.test.mjs` | Guard de `DATABASE_URL` para omitir explícitamente la prueba de integración fuera de CI. | RF-07 |
| `tests/cart-logic.test.mjs` | Casos de carrito con stock 0 e hidratación desde carrito persistido. | RF-01 |
| `tests/order-creation.test.mjs` | Casos de cambio de precio, datos inválidos y totales por forma de entrega. | RF-02 |
| `tests/stock-operations.test.mjs` | Montos inválidos y reposición multi-color al cancelar. | RF-03 |
| `tests/admin-orders.integration.test.mjs` | Evidencia de reposición por color en el flujo admin, si el caso aún no queda cubierto. | RF-03 |
| `docs/plan-de-pruebas.md` | Inventario de flujos, comandos, dependencia de BD, criterio de omisión y resultados. | RF-08, RNF-05 |
| `README.md`, `AGENTS.md`, `MEMORY.md` | Estado HU-26, comandos y decisiones de CI. | DoD |
| `specs/015-hu-26-pruebas-flujos-criticos/*` | Contrato, decisiones y tareas aprobadas. | DoD |

## 3) Decisiones técnicas

- **Base de datos en CI:** servicio PostgreSQL efímero con base `relojeria_test`, URL inyectada como `DATABASE_URL` y `prisma migrate deploy` antes de las pruebas. Alternativa descartada: ejecutar solo pruebas puras, porque dejaría sin verificación automática los flujos transaccionales.
- **Versión de Node:** CI usa Node 24 para igualar el entorno local donde `--experimental-strip-types` fue verificado. Alternativa descartada: Node 20, que no garantiza el soporte del flag usado por el script `test`.
- **Ejecución serial:** `npm test` incluye `--test-concurrency=1`. Alternativa descartada: paralelismo con sufijos aleatorios, porque la prueba de rate limit usa clave determinista y varias pruebas comparten la misma base.
- **Sin dependencias nuevas:** se mantienen `node --test`, Prisma y GitHub Actions ya presentes.
- **Omisión local:** fuera de CI, las pruebas con BD se omiten cuando no hay `DATABASE_URL`; en CI la configuración siempre existe, por lo que la suite completa debe pasar.
- **Sin cambios de negocio:** si una prueba nueva revela una regla distinta a la documentada, se corrige primero la spec; no se altera código de precios, stock o pedidos en esta HU salvo evidencia de prueba.
- **Datos ficticios:** las pruebas siguen usando nombres, correos y teléfonos de prueba; no se registran secretos ni PII real.

## 4) Interfaces y seudocódigo

```text
workflow CI:
  checkout
  setup-node 24 con cache npm
  npm ci
  levantar servicio postgres con healthcheck
  DATABASE_URL=postgresql://.../relojeria_test
  npx prisma migrate deploy
  npm run lint
  npm run build
  npm test
```

```text
prueba con base de datos:
  si DATABASE_URL no existe y no es CI:
    skip con mensaje explícito
  si no:
    crear fixtures con datos ficticios
    ejecutar lógica real
    limpiar filas creadas en finally
```

## 5) Estrategia de pruebas

- `cart-logic.test.mjs`:RF-01, stock disponible 0 para línea nueva y carrito hidratado que respeta stock vigente.
- `order-creation.test.mjs`: RF-02, recálculo tras cambio de precio en BD, rechazo de consentimiento o entrega inválida, y costos/totales de entrega propia e Interrapidísimo.
- `stock-operations.test.mjs` y `admin-orders.integration.test.mjs`: RF-03, cantidades inválidas y cancelación multi-color con reposición por variante.
- `order-rate-limit.integration.test.mjs`: RF-07, omisión sin BD y conteo 5/6 con BD.
- Comandos: `npm.cmd run lint`, `npm.cmd run build`, `npm.cmd test`.

## 6) Riesgos y mitigación

- **CI sin migraciones:** pasaría el build pero fallarían integraciones; se mitiga con `prisma migrate deploy` antes de `npm test`.
- **Node incorrecto:** el flag de TS fallaría en versiones antiguas; se fija Node 24.
- **Carreras por BD compartida:** se serializa la suite y se conserva limpieza por prueba.
- **Falsos vacíos por omisión:** se documenta que en CI no se omiten pruebas de BD y que la suite debe terminar en verde con integraciones ejecutadas.
- **Cambio accidental de negocio:** cualquier diferencia detectada se documenta en spec antes de corregir código.

## 7) Fuera de alcance técnico

- Playwright, Cypress u otros marcos de E2E.
- Cambios de esquema o migraciones nuevas.
- Refactor amplio de la suite existente.
- Despliegue o configuración de secretos de producción.
- HU-24, HU-28, HU-29 y HU-30.
