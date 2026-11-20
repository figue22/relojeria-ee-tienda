# MEMORY.md — Relojería EE
Memoria del proyecto entre sesiones. Máximo ~50 líneas.

## Estado actual
- Sprint 0 y **Sprint 1 completados** (HU-01–HU-04, spec 001).
- **Sprint 2 completado**: 002 (HU-07) y 003 (HU-08/09) vía PR #33; 004 (HU-05) implementada y verificada manualmente (`/products/[id]`, garantía P11 literal, selector de colores/disponibilidad, lint/build/test 37/37).

## Decisiones (y por qué)
- Sin pasarela en MVP (pago WhatsApp, verificación manual). Stock por **color/variante**; ítem guarda precio histórico; productos se **desactivan**.
- Stack: Next.js+TS, PostgreSQL/Prisma, Auth.js, Cloudinary/Supabase Storage, Resend, Vercel Pro. Catálogo desde **BD+seed**, CI en push/PR a `main`.
- Fuentes de verdad: `README.md`, `Docs_Proyecto/Planeacion/*`, `AGENTS.md`; no asumir alcance/datos faltantes.

## Aprendizajes y errores a evitar
- No inventar datos pendientes (HU-30, textos legales, cancelación 3 h). Al confirmar pedido: recalcular totales/stock en servidor y guardar antes de WhatsApp.
- Páginas `[id]/edit` bajo `products` requieren imports relativos `../../actions` y `../../_components/*`.

## Próximos pasos
- Iniciar **Sprint 3** (HU-10, HU-12, HU-31, HU-13, HU-14: stock por color/variante y carrito) con SDD (spec/plan/tareas según backlog).
- Pendientes globales: cuentas/servicios, contenido HU-30, textos legales, campos checkout, política cancelación 3 h.
