# Plan 018 — Ajustes visuales previos al despliegue

Estado: aprobado; implementado; pendiente de PR/merge

## 1) Resumen técnico

Dos cambios localizados de presentación: generar un icono cuadrado para la pestaña a partir del logo existente y hacer que el bloque inferior del footer ocupe el mismo ancho exterior que el bloque superior con la imagen. No se toca lógica de pedidos, stock, estados ni checkout.

## 2) Archivos y responsabilidades

| Archivo | Responsabilidad | RF/RNF |
|---|---|---|
| `app/icon.png` | Icono cuadrado del navegador generado desde el logo existente. | RF-01, RF-02, RNF-02 |
| `app/favicon.ico` | Se elimina para evitar un icono genérico en competencia con `app/icon.png`. | RF-02 |
| `public/images/logoRelojeriaEE.png` | Fuente gráfica existente; no se modifica. | RNF-02 |
| `app/globals.css` | Ajustar `.footer-inner` para igualar el ancho exterior de `.footer-feature`. | RF-03, RF-04 |
| `MEMORY.md` | Registrar la decisión de conservar el flujo de vencimiento actual. | RNF-03 |
| `specs/018-ajustes-predeploy/*` | Contrato, decisiones y tareas aprobadas. | DoD |

## 3) Decisiones técnicas

- **Icono `app/icon.png` (elegida):** Next.js lo publica automáticamente como icono de la pestaña y permite tamaños derivados. *Descartado:* editar `favicon.ico` directamente, porque es menos portable y conservaría un archivo genérico.
- **Logo existente como fuente (elegida):** se genera un PNG cuadrado con fondo transparente, ajustando la proporción dentro del lienzo. *Descartado:* dibujar una versión nueva del logo, porque cambiaría la identidad confirmada.
- **`width: 100%` en `.footer-inner` (elegida):** iguala el ancho exterior de `.footer-feature` manteniendo `max-width` y `box-sizing` globales. *Descartado:* duplicar reglas por breakpoint, porque la causa es el dimensionamiento de la grid item.
- **Sin pruebas unitarias nuevas:** los cambios son de assets y CSS; se validan con build y medición DOM en 360 px y escritorio.

## 4) Algoritmo / pseudocódigo

```text
icono:
  cargo logo original
  creo lienzo cuadrado transparente
  ajusto logo preserving aspect ratio con margen
  guardo app/icon.png
  elimino app/favicon.ico
```

```css
.footer-inner {
  width: 100%;
}
```

## 5) Estrategia de verificación

- `npm.cmd run lint`, `npm.cmd run build`, `npm.cmd test`.
- En navegador: revisar `/` a 360 px y 1280 px.
- Medir en escritorio que `.footer-inner` y `.footer-feature` tengan el mismo `getBoundingClientRect().width`.
- Confirmar que el HTML sirve el icono nuevo y que no queda referencia al icono genérico.

## 6) Riesgos y mitigación

- **Logo recortado:** se usa escala containment con margen y proporción original.
- **El navegador elige el icono viejo:** se elimina el `favicon.ico` anterior y se valida el HTML generado.
- **Footer desalineado en móvil:** se mantiene `max-width`, padding global y sin overflow horizontal.
- **Cambio accidental de pedidos:** no se tocan módulos de pedidos; spec lo declara fuera de alcance.

## 7) Fuera de alcance técnico

- Cambios en Prisma, migraciones, `lib/admin/orders.ts`, endpoints de pedidos o variables de entorno.
- Despliegue real (HU-28).
- Nuevos componentes o dependencias.

Nota de spec 019 (2026-11-25): `.footer-feature` ahora lee la imagen configurada con clave `footerFeature` desde `SiteImage`, con `/images/Imagen5.jpeg` como respaldo; el ajuste de ancho y la validación visual de esta spec se conservan.
