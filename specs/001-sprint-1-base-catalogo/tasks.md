# Tareas 001 — Sprint 1: Base técnica y catálogo visible

Estado: completada

Spec: `specs/001-sprint-1-base-catalogo/spec.md` · Plan: `specs/001-sprint-1-base-catalogo/plan.md`

- [x] **T1. Inicializar base del proyecto (HU-01).** RF-01, RF-03, RNF-01
  - Hecho cuando: existe app Next.js (App Router) + TypeScript con scripts `dev`, `build`, `start`, `lint`, `test` (`node --test`), configuración ESLint/TS, `.gitignore` (incluye `.env`, `.next`, `node_modules`), `.env.example` y `README.md` con comando único para correr localmente y convención de ramas/PR.

- [x] **T2. Configurar CI (HU-01).** RF-02
  - Hecho cuando: `.github/workflows/ci.yml` ejecuta instalación, `npm run lint` y `npm run build` en cada `push` y en cada `pull_request` hacia `main`.

- [x] **T3. Definir modelo de datos y migración inicial (HU-02).** RF-04, RF-05, RF-07
  - Hecho cuando: `prisma/schema.prisma` define `Marca`, `Producto`, `Color` (con stock), `Pedido`, `ItemPedido` (con `precioUnitario` histórico) y `Administrador` con relaciones, y la migración se aplica desde base vacía sin errores.

- [x] **T4. Implementar seed de datos de ejemplo (HU-02).** RF-06, RF-10, RF-12
  - Hecho cuando: `npx prisma db seed` carga marcas y productos en BD con colores/stock e `imagenUrl` válidas, incluyendo al menos productos activos e inactivos para verificar filtrado y estado vacío.

- [x] **T5. Crear lógica pura y pruebas de formato/paginación.** RF-10, RF-11
  - Hecho cuando: `lib/format.ts` (`formatCOP`) y `lib/catalog.ts` (rango/normalización de paginación y `mergeUniqueById`) tienen pruebas en `tests/*.test.mjs` que pasan con `npm test` (`node --test`), cubriendo COP (es-CO), rangos y ausencia de duplicados.

- [x] **T6. Implementar acceso a datos de catálogo (HU-04).** RF-04, RF-10, RF-11, RF-12
  - Hecho cuando: `lib/db.ts`, `lib/products.ts` y acción/servicio de servidor (`app/actions/catalog.ts` o equivalente) consultan BD y devuelven solo productos activos en bloques paginados con orden estable, campos requeridos e indicador de más resultados.

- [x] **T7. Construir layout público responsive (HU-03).** RF-08, RF-09
  - Hecho cuando: `app/layout.tsx`, `app/globals.css`, `components/layout/Header.tsx` y `Footer.tsx` muestran encabezado (identidad/logo, navegación, acceso al carrito) y pie con datos de prueba desde `lib/site.ts`, sin desbordes desde 360 px.

- [x] **T8. Implementar catálogo y estado vacío (HU-04).** RF-10, RF-12, RF-13
  - Hecho cuando: `app/page.tsx` y componentes de catálogo renderizan desde BD el primer bloque de productos activos (imagen con `next/image`, nombre, precio COP) o el mensaje claro de vacío, con configuración necesaria para optimización de imágenes.

- [x] **T9. Implementar paginación “Ver más” (HU-04).** RF-11
  - Hecho cuando: el control “Ver más” carga bloques adicionales desde BD, los acumula sin duplicados y se oculta cuando no hay más resultados.

- [x] **T10. Verificación y documentación final.** RF-01, RF-02, RF-05, RF-06, DoD
  - Hecho cuando: `README.md` documenta setup completo (env, migraciones, seed, comando único), y se verifica localmente `npm run lint`, `npm run build`, `npm test` y flujo de migración+seed desde base vacía; docs afectadas actualizadas.