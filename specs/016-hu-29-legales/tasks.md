# Tareas 016 — HU-29: Publicación de páginas legales

Estado: aprobado; T1-T8 completadas; PR #49 mergeado en `64b9f02` con revisión legal final pendiente

- [x] **T1. Base y contrato.** DoD
  - Hecho cuando: rama `feat/sprint-6-hu29-legales` creada desde `main`; spec 016 aprobada con garantía entregada por el negocio y decisión de una sola página con anclas; plan/tasks creados; MEMORY.md refleja HU-29 en curso.

- [x] **T2. Fuente única de contenido legal.** RF-01–05, RNF-01,03,05
  - Hecho cuando: `lib/legal-content.ts` exporta `LEGAL_SECTIONS` con garantía, términos, datos personales y devoluciones; `LEGAL_DATA_URL = "/legales#datos-personales"`; garantía incluye literalmente “Garantía por funcionamiento: cambio por la misma referencia; si elige otro, se ajusta la diferencia; nunca se devuelve el valor completo”; términos y privacidad referencian COP, Ley 1480/2011 y Ley 1581/2012 según corresponda; no aparece texto provisional ni datos personales reales.

- [x] **T3. Página `/legales`.** RF-01,02,07–09, RNF-04
  - Hecho cuando: `app/(store)/legales/page.tsx` deja de mostrar el placeholder, renderiza índice y secciones desde `LEGAL_SECTIONS`, usa ids `garantia`, `terminos`, `datos-personales` y `devoluciones`, y conserva enlaces existentes de navegación/pie de página.

- [x] **T4. Enlace de consentimiento.** RF-06
  - Hecho cuando: `components/checkout/CheckoutForm.tsx` usa `LEGAL_DATA_URL` para abrir la sección de tratamiento de datos personales en pestaña nueva, sin perder el carrito ni cambiar la validación de consentimiento.

- [x] **T5. Pruebas puras de contenido legal.** RF-01–06, RNF-03
  - Hecho cuando: `tests/legal-content.test.mjs` verifica cuatro secciones, anclas únicas, texto exacto de garantía, COP, Ley 1581/2012, Ley 1480/2011, ausencia de texto provisional y valor de `LEGAL_DATA_URL`.

- [x] **T6. Verificación local y visual.** RF-09, DoD
  - Hecho cuando: `npm.cmd run lint`, `npm.cmd run build` y `npm.cmd test` pasan; `/legales` se revisa en 360 px y escritorio; el enlace del checkout abre `#datos-personales`.

- [x] **T7. Alineación documental.** DoD, RNF-05
  - Hecho cuando: `README.md`, `AGENTS.md` y `MEMORY.md` reflejan HU-29 implementada pero con revisión legal final pendiente antes de cierre definitivo; se registran las fuentes del contenido y la decisión de una sola página con anclas.

- [x] **T8. PR y merge.** DoD
  - Hecho cuando: PR #49 revisado y mergeado a `main` en `64b9f02` sin `opencode.json`, `Docs_Proyecto/Planeacion/imagenes/` ni archivos ajenos; la revisión legal final queda registrada como pendiente en spec/MEMORY.
