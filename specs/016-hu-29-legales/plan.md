# Plan 016 — HU-29: Publicación de páginas legales

Estado: aprobado; implementado y mergeado en PR #49

## 1) Resumen técnico

Reemplazar la página legal provisional por contenido centralizado en `lib/legal-content.ts` y renderizado en la ruta existente `/legales`. La página tendrá cuatro secciones con anclas estables: garantía, términos y condiciones, tratamiento de datos personales y devoluciones. El enlace de consentimiento del checkout apuntará directamente a la sección de datos. No se agregan dependencias ni servicios: se reutilizan estilos y convenciones del proyecto. Los textos se redactan en español de Colombia con referencia a Ley 1581/2012 y Ley 1480/2011, conservando literalmente la regla de garantía entregada por el negocio y dejando registrado que la revisión legal final sigue siendo necesaria antes de cerrar la HU.

## 2) Archivos y responsabilidades

| Archivo | Responsabilidad | RF/RNF |
|---|---|---|
| `lib/legal-content.ts` | Constantes con secciones, anclas, textos y estado de revisión. | RF-01–05, RNF-01,03,05 |
| `app/(store)/legales/page.tsx` | Render de `/legales` con índice, secciones e anclas. | RF-01,02,07,08,09 |
| `components/checkout/CheckoutForm.tsx` | Enlace de consentimiento a `/legales#datos-personales`. | RF-06 |
| `tests/legal-content.test.mjs` | Pruebas puras de presencia de secciones, anclas y reglas críticas. | RF-01–06, RNF-03 |
| `README.md`, `AGENTS.md`, `MEMORY.md` | Estado HU-29, contenido legal y revisión pendiente. | DoD |
| `specs/016-hu-29-legales/*` | Contrato, decisiones y tareas aprobadas. | DoD |

## 3) Decisiones técnicas

- **Una sola ruta:** `/legales` con anclas. Alternativa descartada: rutas separadas, porque el checkout y la navegación ya apuntan a una única página y no hay contenido tan extenso que justifique más rutas.
- **Contenido en constante de dominio:** `lib/legal-content.ts`. Alternativa descartada: texto embebido en JSX, porque dificulta probarlo y reutilizarlo.
- **Sin CMS ni base de datos:** el contenido es documental y cambia poco; se actualiza por PR.
- **Anclas estables:** `garantia`, `terminos`, `datos-personales` y `devoluciones`; el checkout usa `LEGAL_DATA_URL`.
- **Estilos existentes:** se reutilizan `cart-page`, `cart-title`, `admin-card` y enlaces existentes; se evitan estilos inline nuevos salvo necesidad puntual.
- **Estado legal:** los textos de términos y privacidad son propuesta del proyecto; el contenido debe revisarse con asesor legal antes de considerar la HU cerrada.

## 4) Interfaces y seudocódigo

```ts
export type LegalSection = {
  id: string;
  title: string;
  paragraphs: string[];
};

export const LEGAL_SECTIONS: LegalSection[] = [...];
export const LEGAL_DATA_URL = "/legales#datos-personales";
export const LEGAL_REVIEW_STATUS = "pendiente de revisión legal";
```

```text
página /legales:
  título
  índice con enlaces a #garantia, #terminos, #datos-personales, #devoluciones
  para cada sección:
    <section id={id}>
      <h2>{title}</h2>
      párrafos
```

## 5) Contenido previsto

- **Garantía:** texto literal del negocio: “Garantía por funcionamiento: cambio por la misma referencia; si elige otro, se ajusta la diferencia; nunca se devuelve el valor completo.” Se enmarca sin desconocer derechos irrenunciables del consumidor.
- **Términos:** alcance de la tienda, precios en COP, stock por color, validación de pedido, pago manual sin tarjetas, entregas y costos vigentes, plazo de pago de 3 h y contacto por WhatsApp.
- **Datos personales:** responsable, datos recogidos en checkout, finalidades, base legal, conservación, derechos Ley 1581/2012, revocación y canal de contacto; sin datos de tarjetas.
- **Devoluciones:** gestión por garantía, supuestos legales de la Ley 1480/2011 y canal para solicitudes; sin contradecir la regla de garantía.

## 6) Estrategia de pruebas

- `tests/legal-content.test.mjs` verifica las cuatro secciones y sus ids, el texto exacto de garantía, la presencia de COP, Ley 1581/2012, Ley 1480/2011, ausencia de texto provisional y el valor de `LEGAL_DATA_URL`.
- Verificación manual: `/legales` en móvil desde 360 px y escritorio; enlace del checkout abre la sección de datos en pestaña nueva.
- Comandos: `npm.cmd run lint`, `npm.cmd run build`, `npm.cmd test`.

## 7) Riesgos y mitigación

- **Redacción que desconozca derechos del consumidor:** se enmarca la garantía y las devoluciones con referencia a Ley 1480/2011 y se registra revisión legal pendiente.
- **Enlace roto desde checkout:** se prueba la constante `LEGAL_DATA_URL` y se revisa el href en el componente.
- **Anclas duplicadas o inexistentes:** las ids viven solo en `LEGAL_SECTIONS` y la página itera esa lista.
- **Contenido provisional no detectado:** la prueba falla si aparece “provisional” o “se publicarán aquí”.
- **Cambio de alcance:** cualquier nueva política comercial se registra primero en la spec.

## 8) Fuera de alcance técnico

- HU-30 “Quiénes somos”.
- HU-24 correo de confirmación al cliente.
- Dominio propio, despliegue o secretos de producción.
- CMS, i18n, rutas adicionales o cambio de reglas de negocio.
