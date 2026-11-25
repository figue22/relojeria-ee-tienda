# Plan 017 — HU-30: Página «Quiénes somos»

Estado: aprobado; implementado; pendiente de PR/merge

## 1) Resumen técnico

Crear la ruta pública `/quienes-somos` que hoy falta y dejar los datos del negocio en una fuente única. `lib/site.ts` pasa a contener dirección, horario, presentación y redes definitivas; `lib/about-content.ts` concentra la foto, los mensajes de entrega y el mensaje de WhatsApp. La página reutiliza el shell de la tienda, `next/image` y estilos existentes, sin CMS ni dependencias nuevas. El pie de página queda alineado automáticamente porque ya consume `lib/site.ts`.

## 2) Archivos y responsabilidades

| Archivo | Responsabilidad | RF/RNF |
|---|---|---|
| `lib/site.ts` | Dirección, horario, presentación, WhatsApp y redes definitivas. | RF-03,04,06,08, RNF-01,03 |
| `lib/about-content.ts` | Imagen, copys de entrega y mensaje de WhatsApp. | RF-02,05,07, RNF-04 |
| `app/(store)/quienes-somos/page.tsx` | Página con foto, presentación, «Visítanos», «Cómo recibes tu pedido» y botones. | RF-01–09, RNF-01,04,05 |
| `app/globals.css` | Estilos responsive de la nueva página. | RF-09, RNF-01,05 |
| `tests/about-content.test.mjs` | Pruebas puras de datos definitivos, entrega y enlace de WhatsApp. | RF-03–07, RNF-03 |
| `README.md`, `AGENTS.md`, `MEMORY.md`, `docs/plan-de-pruebas.md` | Estado HU-30, datos definitivos y registro de pruebas. | DoD |
| `specs/017-hu-30-quienes-somos/*` | Contrato, decisiones y tareas aprobadas. | DoD |

## 3) Decisiones técnicas

- **Fuente única en `lib/site.ts`:** evita dirección/horario duplicados entre página y footer. Alternativa descartada: declarar los datos dentro del JSX.
- **Contenido de entrega en `lib/about-content.ts`:** permanece separado de los datos de contacto pero sigue siendo estático y versionado. Alternativa descartada: importar reglas de `lib/delivery.ts` para texto marketing, porque son constantes de checkout y no copys públicos.
- **`next/image` con `fill`:** la imagen ya existe y se usa en el hero del catálogo. Alternativa descartada: `<img>` sin optimizar.
- **Sin datos de prueba:** la prueba falla si aparece “Dirección de prueba” o “dato de prueba” en `lib/site.ts`.
- **Sin nuevas integraciones:** WhatsApp se construye con `buildWhatsAppUrl`, ya existente.
- **Cobertura visual:** 360 px, tablet y escritorio, con verificación de overflow horizontal.

## 4) Interfaces y seudocódigo

```ts
site.address = "Carrera 9 bis #12-11 central - Chinchiná Caldas";
site.schedule = "De lunes a sábado de 9:00 a. m. a 9:00 p. m.";
site.presentation = [p1, p2, p3];
```

```ts
export const ABOUT_IMAGE = "/images/QuienesSomos.jpeg";
export const ABOUT_WHATSAPP_MESSAGE = "Hola, quiero información sobre Relojería EE";
export const ABOUT_DELIVERY_ITEMS = [
  { title: "Recogida en el local", detail: "Gratis..." },
  { title: "Domicilio", detail: "Chinchiná gratis; Manizales $6.000; Villamaría $5.000." },
  { title: "Otras ciudades", detail: "Interrapidísimo, costo por confirmar." },
];
```

```text
página /quienes-somos:
  título
  foto principal
  presentación
  tarjeta Visítanos: dirección, horario, WhatsApp, Facebook, Instagram
  tarjeta Cómo recibes tu pedido
  botón Escribir por WhatsApp
  botón Ver catálogo
```

## 5) Estrategia de pruebas

- `tests/about-content.test.mjs`: dirección, horario, tres párrafos de presentación, Facebook confirmado, ausencia de texto de prueba, tres formas de entrega con “por confirmar” y URL `wa.me` construida desde `site.whatsapp`.
- Verificación visual en 360 px, tablet y escritorio; sin scroll horizontal.
- Comandos: `npm.cmd run lint`, `npm.cmd run build`, `npm.cmd test`.

## 6) Riesgos y mitigación

- **Datos duplicados:** se mitiga con `lib/site.ts` como fuente única y sin literals en el JSX.
- **Imagen con warning de aspecto:** se usa `fill` dentro de un contenedor con altura definida.
- **Enlace de WhatsApp incorrecto:** se construye desde `site.whatsapp` y se prueba la URL.
- **Footer desincronizado:** ya consume `site`, por lo que la actualización de datos lo alinea automáticamente.
- **Cambio de alcance a producción:** HU-28 queda fuera de esta HU.

## 7) Fuera de alcance técnico

- HU-28 despliegue, cuentas, secretos y RUT.
- Revisión legal pendiente de HU-29.
- Cambios en checkout, precios, stock o pedidos.
- Nuevas imágenes o redes no confirmadas.
