# Tareas 018 — Ajustes visuales previos al despliegue

Estado: aprobado; T1-T4 completos; T5 pendiente

- [x] **T1. Base y aprobación.** RF-01–04
  - Hecho cuando: rama `feat/sprint-7-ajustes-predeploy` creada desde `main`, spec 018 aprobada y plan/tareas creados.

- [x] **T2. Icono de la pestaña.** RF-01, RF-02, RNF-02
  - Hecho cuando: `app/icon.png` contiene el logo de Relojería EE adaptado a lienzo cuadrado con fondo transparente, `app/favicon.ico` fue eliminado y el build sirve el icono nuevo.

- [x] **T3. Ancho del footer.** RF-03, RF-04
  - Hecho cuando: `.footer-inner` usa el mismo ancho exterior que `.footer-feature` en escritorio y no aparece scroll horizontal a 360 px.

- [x] **T4. Validación local y visual.** RF-01–04
  - Hecho cuando: `npm.cmd run lint`, `npm.cmd run build` y `npm.cmd test` pasan; la medición DOM confirma igualdad de anchos del footer; la pestaña muestra el logo en el navegador.

- [ ] **T5. Cierre documental y PR.** DoD
  - Hecho cuando: `MEMORY.md` registra que el vencimiento de pedidos queda sin cambios; PR revisado y mergeado a `main` sin archivos ajenos.
