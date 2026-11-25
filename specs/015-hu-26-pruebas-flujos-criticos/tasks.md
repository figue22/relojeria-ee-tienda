# Tareas 015 — HU-26: Pruebas automáticas de flujos críticos

Estado: aprobado; T1-T9 completadas; T10 PR #47 abierto con CI en verde; merge pendiente

- [x] **T1. Base y contrato.** DoD
  - Hecho cuando: rama `feat/sprint-6-hu26-pruebas-ci` creada desde `main`; spec 015 aprobada con decisión de PostgreSQL temporal en CI; plan/tasks creados; MEMORY.md refleja HU-26 en curso.

- [x] **T2. Plan de pruebas documental.** RF-08, RNF-05
  - Hecho cuando: `docs/plan-de-pruebas.md` lista flujos críticos, archivos que los cubren, comandos, dependencia de `DATABASE_URL`, criterio de omisión y espacio para registrar el resultado de ejecución.

- [x] **T3. Integración continua con base de datos.** RF-04,05,06,09, RNF-01
  - Hecho cuando: `.github/workflows/ci.yml` usa Node 24, servicio PostgreSQL con healthcheck, `DATABASE_URL`, `npx prisma migrate deploy` y ejecuta lint, build y `npm test`; cualquier fallo de prueba marca el job como fallido.

- [x] **T4. Ejecución serial y omisión explícita.** RF-04,07, RNF-01
  - Hecho cuando: `package.json` ejecuta `node --experimental-strip-types --test --test-concurrency=1`; `tests/order-rate-limit.integration.test.mjs` se omite sin `DATABASE_URL` y pasa con BD disponible.

- [x] **T5. Pruebas de carrito.** RF-01
  - Hecho cuando: `tests/cart-logic.test.mjs` cubre stock 0 para línea nueva y carrito persistido hidratado que respeta el stock vigente.

- [x] **T6. Pruebas de pedido.** RF-02
  - Hecho cuando: `tests/order-creation.test.mjs` cubre recálculo tras cambio de precio en BD, rechazo de consentimiento o entrega inválida y costos/totales de entrega propia e Interrapidísimo.

- [x] **T7. Pruebas de stock por color.** RF-03
  - Hecho cuando: `tests/stock-operations.test.mjs` cubre montos 0, negativo y fraccionario, y `tests/admin-orders.integration.test.mjs` o el archivo equivalente cubre reposición multi-color al cancelar.

- [x] **T8. Verificación local y documental.** RF-08,09, DoD
  - Hecho cuando: `npm.cmd run lint`, `npm.cmd run build` y `npm.cmd test` pasan con `DATABASE_URL`; se registra el resultado en `docs/plan-de-pruebas.md`; se comprueba que sin `DATABASE_URL` solo se omiten las pruebas de integración previstas.

- [x] **T9. Alineación de documentación.** DoD
  - Hecho cuando: `README.md`, `AGENTS.md` y `MEMORY.md` reflejan HU-26 implementada, CI con suite completa y comandos vigentes.

- [ ] **T10. PR y merge.** DoD
  - Hecho cuando: PR revisado y mergeado a `main` sin `opencode.json` ni archivos ajenos.
