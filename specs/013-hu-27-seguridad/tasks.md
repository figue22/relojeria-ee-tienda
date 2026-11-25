# Tareas 013 — HU-27: Revisión de seguridad antes de publicar

Estado: completado funcionalmente (PR #45 mergeado; queda validación visual en navegador)

- [x] **T1. Spec/plan/tasks y rama base.** DoD
  - Hecho cuando: spec 013 aprobada, plan/tasks creados; rama `feat/sprint-6-hu27-seguridad` creada desde `main` actualizado; MEMORY.md indicó HU-27 en curso.

- [x] **T2. Modelo y migración rate limit.** RF-03, RNF-02,04
  - Hecho cuando: `OrderRateLimitHit` existe en `prisma/schema.prisma` con `keyHash`, `createdAt` e índice `[keyHash, createdAt]`; migración creada/aplicable; sin IP en texto plano.

- [x] **T3. Dominio rate limit puro + tests unitarios.** RF-03,08, RNF-02,06
  - Hecho cuando: `lib/security/rate-limit.ts` expone constantes 5/60min, extracción IP, hash HMAC no reversible, evaluación de ventana/contador; tests unitarios cubren casos normales y borde.

- [x] **T4. Persistencia/consumo rate limit e integración checkout.** RF-03,08, RNF-03,04
  - Hecho cuando: `lib/orders/order-rate-limit.ts` consume límite atómicamente por clave; `app/actions/order.ts` rechaza antes de crear pedido/descontar stock/enviar correo con mensaje claro.

- [x] **T5. Checklist de seguridad y evidencia.** RF-01,02,04,05,06,07, RNF-01,05
  - Hecho cuando: `docs/seguridad.md` cubre accesos admin, validación checkout, secretos/env, límites subida, datos personales/pagos, rate limit, logs/PII, dependencias/config y hallazgos con evidencia y estado.

- [x] **T6. Verificación, docs finales y PR.** DoD, RNF-06
  - Hecho cuando: `npm.cmd run lint`, `npm.cmd run build`, `npm.cmd test` en verde (133/133); verificación funcional backend/BD registrada (5 permitidos, 6º bloqueado sin pedido/stock/correo); docs finales actualizados; PR #45 mergeado sin `opencode.json` ni archivos ajenos.
