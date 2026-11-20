# MEMORY.md — Relojería EE
Memoria del proyecto entre sesiones. Máximo ~50 líneas.

## Estado actual
- Sprint 0 y **Sprint 1 completados** (HU-01–HU-04, spec 001).
- Sprint 2 SDD: **002 (HU-07) implementada y verificada**. **003 (HU-08/09) implementada y verificada** (T1–T9; Cloudinary/upload, validaciones, admin productos listado/crear/editar, RF-11 en BD; lint/build/test 31/31). **004** borrador pendiente de aprobación (requiere texto literal garantía P11).

## Decisiones (y por qué)
- Sin pasarela en MVP (pago WhatsApp, verificación manual). Stock por **color/variante**; ítem guarda precio histórico; productos se **desactivan**.
- Stack: Next.js+TS, PostgreSQL/Prisma, Auth.js, Cloudinary/Supabase Storage, Resend, Vercel Pro. Catálogo desde **BD+seed**, CI en push/PR a `main`.
- Fuentes de verdad: `README.md`, `Docs_Proyecto/Planeacion/*`, `AGENTS.md`; no asumir alcance/datos faltantes.

## Aprendizajes y errores a evitar
- No inventar datos pendientes (HU-30, textos legales, cancelación 3 h). Al confirmar pedido: recalcular totales/stock en servidor y guardar antes de WhatsApp.
- Páginas `[id]/edit` bajo `products` requieren imports relativos `../../actions` y `../../_components/*`.

## Próximos pasos
- Revisar/aprobar spec 004 (requiere texto literal garantía P11) y definir su plan/tareas; continuar HU-05 según backlog Sprint 2.
- Pendientes globales: cuentas/servicios, contenido HU-30, textos legales, campos checkout, política cancelación 3 h.
