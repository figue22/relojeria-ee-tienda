# MEMORY.md — Relojería EE
Memoria del proyecto entre sesiones. Máximo ~50 líneas: resume o elimina lo que ya no aporte.

## Estado actual
- Sprint 0 completado (documentación). **Sprint 1 completado** (HU-01–HU-04).
- SDD: `specs/001-sprint-1-base-catalogo/` **implementada** (T1–T10). Base: Next.js+TS, CI, Prisma 6 + PostgreSQL, migración `init` y seed.
- Catálogo público desde BD: layout responsive, `next/image`, precio COP, estado vacío y “Ver más” sin duplicados. Seed con 10 activos + 1 inactivo (paginación visible). `lint/build/test` y `migrate reset`+seed verificados.

## Decisiones (y por qué)
- Sin pasarela en MVP (pedido pendiente de pago vía WhatsApp, verificación manual). Stock por **color/variante**; ítem guarda precio histórico; productos se **desactivan**.
- Stack: Next.js+TS, PostgreSQL/Prisma, Auth.js, Cloudinary/Supabase Storage, Resend, Vercel Pro.
- Spec 001: catálogo desde **BD exclusiva + seed**; CI en **push y pull_request** a `main`; footer con **datos de prueba** (negocio/redes/dirección) reemplazables. Mockups UI disponibles.
- Fuentes de verdad: `README.md`, `Docs_Proyecto/Planeacion/*`, `AGENTS.md`; no asumir alcance o datos faltantes.

## Aprendizajes y errores a evitar
- No inventar datos pendientes (HU-30 real, textos legales, cancelación 3 h). Al confirmar pedido: recalcular totales/stock en servidor y guardar antes de abrir WhatsApp.

## Próximos pasos
- Iniciar Sprint 2 (HU-05,07,08,09): auth admin, publicación de productos y detalle con colores (nueva spec/plan/tareas).
- Pendientes globales: cuentas/servicios, contenido HU-30, textos legales, campos obligatorios checkout, política cancelación 3 h.
