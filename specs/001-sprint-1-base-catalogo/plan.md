# Plan 001 — Sprint 1: Base técnica y catálogo visible

Estado: pendiente de aprobación

Spec: `specs/001-sprint-1-base-catalogo/spec.md` (borrador aprobado). Cubre HU-01, HU-02, HU-03, HU-04 (RF-01 a RF-13, RNF-01 a RNF-03).

## Referencias de UI (mockups)
- Catálogo móvil (Sprint 1): `Docs_Proyecto/Planeacion/mockups/movil/1 Catálogo.png`
- Catálogo web (Sprint 1): `Docs_Proyecto/Planeacion/mockups/web/Web 1 Catálogo.png`
- Resto de pantallas en `Docs_Proyecto/Planeacion/mockups/{movil,web}/` corresponden a sprints posteriores (fuera de alcance). Nota: los mockups no pudieron visualizarse en esta sesión por limitación del entorno; durante la implementación la UI del layout y catálogo debe alinearse con estos archivos y ante dudas visuales se confirmará con el usuario.

## Archivos y responsabilidades

| Archivo/ruta | Responsabilidad | RF/RNF |
|---|---|---|
| `package.json` | Scripts `dev`, `build`, `start`, `lint`, `test`; dependencias del stack aprobado | RF-01, RF-02 |
| `next.config.ts` (o `.mjs`) | Configuración Next.js; `images.remotePatterns` para URLs de imágenes del seed/catálogo | RF-13 |
| `tsconfig.json` | Configuración TypeScript | RF-01 |
| `eslint.config.*` / config ESLint | Reglas de lint del proyecto | RF-02 |
| `.gitignore` | Excluir `node_modules`, `.next`, `.env`, artefactos | RNF-01 |
| `.env.example` | Plantilla de variables requeridas sin valores reales (`DATABASE_URL`, etc.) | RNF-01 |
| `.github/workflows/ci.yml` | CI: instala dependencias y ejecuta lint y compilación en `push` y `pull_request` hacia `main` | RF-02 |
| `README.md` | Comando único para correr localmente, requisitos previos, setup (env, migrate, seed), convención de ramas/PR | RF-01, RF-03 |
| `prisma/schema.prisma` | Modelo: `Marca`, `Producto`, `Color` (stock), `Pedido`, `ItemPedido`, `Administrador` y relaciones | RF-04, RF-07 |
| `prisma/migrations/*` | Migraciones versionadas aplicables desde base vacía | RF-05 |
| `prisma/seed.ts` | Carga de datos de ejemplo (marcas, productos activos/inactivos, colores con stock) en BD | RF-06, RF-10, RF-12 |
| `prisma.config.*` / config de seed en `package.json` | Habilita `npx prisma db seed` | RF-06 |
| `lib/db.ts` | Singleton de `PrismaClient` para evitar múltiples instancias en desarrollo | RF-04, RF-10, RF-11 |
| `lib/site.ts` | Datos de contacto de prueba (nombre negocio, enlaces redes, dirección) y constantes de UI compartidas | RF-08 |
| `lib/format.ts` | Funciones puras de formato (precio COP) | RF-10 |
| `lib/catalog.ts` | Lógica pura de catálogo/paginación (cálculo de rangos, tamaño de página, normalización) y tipos auxiliares sin acceso a BD | RF-11 |
| `lib/products.ts` | Consultas de catálogo a BD: solo productos activos, orden estable, paginación por bloques, campos requeridos (imagen, nombre, precio) | RF-10, RF-11, RF-12 |
| `app/layout.tsx` | Layout raíz: importa estilos globales, renderiza `Header`, contenido y `Footer` | RF-08, RF-09 |
| `app/globals.css` | Estilos base, tipografía, variables y reglas responsive (mín. 360 px) | RF-09 |
| `app/page.tsx` | Página de catálogo: obtiene primer bloque desde BD y compone grid, estado vacío y control “Ver más” | RF-10, RF-11, RF-12 |
| `components/layout/Header.tsx` | Encabezado: identidad/logo, navegación y acceso al carrito (enlace/ícono, sin carrito funcional) | RF-08, RF-09 |
| `components/layout/Footer.tsx` | Pie con datos de contacto de prueba desde `lib/site.ts` | RF-08 |
| `components/catalog/ProductCard.tsx` | Tarjeta: imagen optimizada, nombre y precio COP | RF-10, RF-13 |
| `components/catalog/CatalogGrid.tsx` | Renderiza colección de tarjetas | RF-10 |
| `components/catalog/CatalogLoadMore.tsx` | Componente cliente: botón “Ver más”, solicita siguiente bloque y acumula resultados sin duplicados | RF-11 |
| `components/catalog/EmptyCatalog.tsx` | Mensaje claro cuando no hay productos activos | RF-12 |
| `app/actions/catalog.ts` (o endpoint equivalente) | Acción/servicio de servidor para obtener un bloque paginado de productos activos desde BD | RF-10, RF-11 |
| `tests/format.test.mjs` | Pruebas de `formatCOP` (y equivalentes) con `node --test` | RF-10 |
| `tests/catalog.test.mjs` | Pruebas de helpers puros de paginación/rango/sin duplicados | RF-11 |
| `docs/` (si aplica) | Notas de setup/despliegue de pruebas actualizadas | DoD |

## Funciones puras (con "hoy" como parámetro)
Ninguna función de dominio de este sprint depende de `hoy`/fecha actual. Funciones puras previstas (sin efectos secundarios, sin acceso a BD/red):

- `formatCOP(amount: number): string` — formatea un monto en pesos colombianos para mostrar en UI (locale `es-CO`, moneda COP). [RF-10]
- `getPageRange({ page, pageSize, total? })` / `normalizePagination({ skip, take, pageSize })` — calcula `skip/take` y límites válidos para bloques de catálogo. [RF-11]
- `mergeUniqueById(existing, incoming): Product[]` (o genérico por `id`) — concatena bloques evitando duplicados por identificador. [RF-11]

> Regla futura (fuera de este sprint): lógica dependiente de tiempo (p. ej. vencimiento de pago a 3 h) deberá modelarse como función pura recibiendo `(createdAt, now, hours)` en `lib/`, según constitución.

## Algoritmo (pseudocódigo)

### Migraciones y seed (HU-02, RF-04–RF-07)
1. Definir esquema Prisma con relaciones: `Marca 1-N Producto`, `Producto 1-N Color`, `Producto 1-N ItemPedido`, `Pedido 1-N ItemPedido`, `Color 1-N ItemPedido`; `Administrador` independiente.
2. Campos mínimos: `Producto.activo` (bool), `Producto.nombre`, `Producto.precio` (decimal/int en COP), `Producto.imagenUrl`, `Producto.marcaId`; `Color.nombre`, `Color.stock`; `ItemPedido.cantidad`, `ItemPedido.precioUnitario` (precio histórico), refs a `Pedido` y `Color` (y/o producto según esquema final coherente); `Pedido` con datos de contacto/envío/estado/forma de entrega/guía opcional (estructura preparada; sin flujo de compra en este sprint).
3. Ejecutar `prisma migrate dev`/`migrate deploy` desde base vacía → tablas creadas sin error (RF-05).
4. Seed (`prisma db seed`): crear N marcas y productos de ejemplo, algunos `activo=true` y al menos uno `activo=false`, cada producto con ≥1 color y stock; incluir `imagenUrl` válidas para `next/image` (RF-06).

### Consulta de catálogo (HU-04, RF-10–RF-12)
1. Entrada: `skip` (>=0), `take` (= `PAGE_SIZE`, p. ej. 8 o 12 según mockup).
2. `where: { activo: true }`, `orderBy` estable (p. ej. `createdAt desc, id desc`), `select` imagen/nombre/precio/id.
3. Devolver `{ items, hasMore }` donde `hasMore = items.length == take` (o mediante conteo/consulta adicional) para controlar visibilidad de “Ver más”.
4. Página inicial (RSC): pedir primer bloque (`skip=0`). Si `items` vacío → render `EmptyCatalog` (RF-12). Si no → render grid + botón si `hasMore`.

### “Ver más” (RF-11)
1. Estado cliente: `items` renderizados, `skipActual`.
2. Al clic: llamar acción de servidor `loadMore({ skip: skipActual, take: PAGE_SIZE })`.
3. Recibir `newItems`; `items = mergeUniqueById(items, newItems)`; `skipActual += newItems.length` (o `+ take` según contrato); ocultar botón si `!hasMore`.
4. Garantía: no duplicados aunque haya reintentos (merge por id) y orden consistente por `orderBy` estable.

### Layout responsive (HU-03, RF-08–RF-09)
1. `layout.tsx` compone Header + `main` + Footer; contenedor fluido con padding y ancho máximo acorde a mockups.
2. Header: logo/nombre, navegación (enlaces públicos disponibles en este sprint, p. ej. inicio/catálogo) y acceso a carrito (ícono/enlace a ruta placeholder `/carrito` o ancla, sin lógica de compra).
3. Footer: lee datos de `lib/site.ts` (nombre, redes, dirección de prueba) y los muestra.
4. CSS: grid/flex adaptable; sin overflow horizontal desde 360 px; imágenes/tipografía escalables.

## Interfaz
- **Rutas públicas:** `/` catálogo (HU-04) dentro del layout (HU-03). Enlaces de navegación/carrito pueden apuntar a rutas placeholder no implementadas funcionalmente en este sprint.
- **Header:** identidad “Relojería EE” (placeholder/logo), navegación visible en móvil y escritorio, acceso al carrito siempre disponible.
- **Footer:** nombre del negocio, enlaces a redes y dirección de prueba (texto configurable en `lib/site.ts`), reemplazables luego por el cliente.
- **Catálogo:** grid de tarjetas (imagen, nombre, precio COP), botón “Ver más” al final cuando hay más resultados, mensaje claro de vacío cuando no hay activos. Presentación alineada a `Docs_Proyecto/Planeacion/mockups/{movil,web}/1 Catálogo*`.
- **Accesibilidad básica:** imágenes con texto alternativo (nombre del producto), botón “Ver más” con etiqueta clara.

## Decisiones justificadas (y alternativa descartada)

| Decisión | Justificación | Alternativa descartada |
|---|---|---|
| Paginación “Ver más” con Server Action + componente cliente que acumula bloques | Cumple RF-11 desde BD sin recargar página completa; simple y acorde al control explícito del mockup | Paginación por URL `?page=` con recarga completa (peor continuidad visual) o scroll infinito (no pedido) |
| Catálogo 100% desde BD + seed obligatorio | Alineado a aclaración de spec y HU-02/04; datos consistentes y repetibles | Datos estáticos/mocks en memoria (rechazado por spec) |
| CI en `push` y `pull_request` a `main` ejecutando `lint` y `build` | Cubre RF-02 y valida integración antes de merge | Solo `push` o solo `pull_request` (no cubre el criterio aclarado) |
| Imágenes con `next/image` y `remotePatterns` controlados | Optimización/carga eficiente (RF-13, RNF-02) y control de orígenes | `<img>` nativo (menos optimización) o permitir todos los dominios (riesgo innecesario) |
| Lógica de formato/paginación en `lib/` como funciones puras | Testeable, reutilizable y separada de UI/BD (constitución) | Lógica inline en componentes (difícil de probar y mantener) |
| Seed con `prisma db seed` (script TS) y runner de Prisma | Integrado al flujo estándar de Prisma, reproducible | Scripts SQL manuales (más frágiles ante cambios de esquema) |
| Estrategia de pruebas con `node --test` sobre módulos de lógica pura | Usa runner integrado de Node (sin framework adicional) alineado al skill SDD; valida reglas críticas del sprint | Jest/Vitest (dependencias/config extra no necesarias para el alcance actual) |

## Estrategia de tests (`node --test`)

- **Comando:** `npm test` ejecuta `node --test` (configurado en HU-01). Las pruebas apuntan a lógica pura en `lib/` (RF-10, RF-11).
- **Ubicación:** `tests/*.test.mjs` (o convención equivalente compatible con `node --test`).
- **Cobertura mínima del sprint:**
  - `format.test.mjs` → `formatCOP`: formatea valores representativos en COP (`es-CO`) y casos borde básicos (0, miles/millones). Cubre RF-10.
  - `catalog.test.mjs` → helpers de paginación/`mergeUniqueById`: rangos `skip/take`, páginas consecutivas y ausencia de duplicados al unir bloques. Cubre RF-11.
- **Verificaciones no unitarias (ejecutadas como parte de validación/CI o comandos documentados):**
  - `prisma migrate` desde base vacía y `prisma db seed` completan sin error (RF-05, RF-06).
  - `npm run lint` y `npm run build` en CI (RF-02).
- **Ejecución:** local con `npm test` y, cuando exista el entorno de CI del proyecto, incluir `npm test` en el flujo si no contradice RF-02 (recomendado por constitución para lógica crítica).
- **Fuera de alcance de tests automatizados en este sprint:** e2e/UI visual, flujos de compra/stock transaccional, auth/admin (sprints posteriores).

## Trazabilidad HU ↔ RF
- HU-01: RF-01, RF-02, RF-03
- HU-02: RF-04, RF-05, RF-06, RF-07
- HU-03: RF-08, RF-09
- HU-04: RF-10, RF-11, RF-12, RF-13
