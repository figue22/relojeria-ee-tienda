# Tareas 017 — HU-30: Página «Quiénes somos»

Estado: aprobado; T1-T8 completos; T9 pendiente

- [x] **T1. Base y contrato.** DoD
  - Hecho cuando: rama `feat/sprint-7-hu30-quienes-somos` creada desde `main`; spec 017 aprobada con dirección, horario, presentación, foto y Facebook confirmados; plan/tasks creados; MEMORY.md refleja HU-30 en curso.

- [x] **T2. Datos definitivos del negocio.** RF-03,04,06,08, RNF-01,03
  - Hecho cuando: `lib/site.ts` contiene la dirección “Carrera 9 bis #12-11 central - Chinchiná Caldas”, el horario “De lunes a sábado de 9:00 a. m. a 9:00 p. m.”, los tres párrafos de presentación aprobados, WhatsApp `573014133930`, Facebook `https://www.facebook.com/profile.php?id=61590861265743` con texto “La Relojería EE” e Instagram `@larelojeria.ee`; no queda texto de prueba.

- [x] **T3. Contenido de la página.** RF-02,05,07, RNF-04,05
  - Hecho cuando: `lib/about-content.ts` exporta imagen confirmada, tres formas de entrega alineadas con la regla vigente y mensaje de WhatsApp; Interrapidísimo conserva “costo por confirmar”.

- [x] **T4. Ruta `/quienes-somos`.** RF-01–09
  - Hecho cuando: `app/(store)/quienes-somos/page.tsx` muestra título, foto, presentación, «Visítanos», «Cómo recibes tu pedido», botones «Escribir por WhatsApp» y «Ver catálogo», usando `lib/site.ts` y `lib/about-content.ts` como fuentes.

- [x] **T5. Estilos responsive.** RF-09, RNF-01,05
  - Hecho cuando: `app/globals.css` da soporte a móvil desde 360 px, tablet y escritorio sin overflow horizontal, reutilizando la estética oscura/dorada existente.

- [x] **T6. Pruebas puras.** RF-03–07, RNF-03
  - Hecho cuando: `tests/about-content.test.mjs` verifica datos definitivos, ausencia de texto de prueba, entrega con costo por confirmar y URL `wa.me` generada desde `site.whatsapp`.

- [x] **T7. Verificación local y visual.** RF-09, DoD
  - Hecho cuando: `npm.cmd run lint`, `npm.cmd run build` y `npm.cmd test` pasan; `/quienes-somos` se revisa en 360 px, tablet y 1280 px sin overflow; enlaces de WhatsApp y catálogo funcionan.

- [x] **T8. Alineación documental.** DoD
  - Hecho cuando: `README.md`, `AGENTS.md`, `MEMORY.md` y `docs/plan-de-pruebas.md` reflejan HU-30 implementada con datos definitivos, HU-28 aún pendiente y revisión legal de HU-29 aún pendiente.

- [ ] **T9. PR y merge.** DoD
  - Hecho cuando: PR revisado y mergeado a `main` sin `opencode.json`, `Docs_Proyecto/Planeacion/imagenes/` ni archivos ajenos.
