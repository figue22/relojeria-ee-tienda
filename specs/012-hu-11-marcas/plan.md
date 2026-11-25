# Plan 012 - HU-11: Gestionar marcas

Estado: aprobado
Spec: `specs/012-hu-11-marcas/spec.md`

## 1. Archivos y responsabilidades

- `prisma/schema.prisma`: sin cambio de modelo previsto. Se mantiene `Brand.name @unique` (case-sensitive exacto en BD) y se agrega validación de unicidad normalizada en servidor; si se detecta riesgo de colisión por carrera, se documenta y se mitiga con verificación transaccional.
- `lib/admin/brands.ts` (nuevo): dominio/admin de marcas. Normalización, validación, listado con conteo, crear, renombrar, eliminar. Sin acceso directo desde cliente.
- `app/admin/(panel)/brands/page.tsx` (nuevo): lista admin de marcas, conteo de productos, formularios/acciones crear-renombrar-eliminar, estados vacío/error/éxito.
- `app/admin/(panel)/brands/actions.ts` (nuevo): server actions `createBrandAction`, `renameBrandAction`, `deleteBrandAction`; requieren `requireAdmin()`, validan, llaman dominio, `revalidatePath` de marcas/productos/filtros/catálogo.
- `app/admin/(panel)/brands/_components/*` (nuevo, si hace falta): UI cliente pequeña para confirmación de eliminación y feedback inline; seguir patrón visual de admin existente.
- `app/admin/(panel)/layout.tsx`: agregar enlace de navegación “Marcas”.
- `lib/products.ts`: ya filtra marcas con producto activo y orden alfabético; ajustar solo si se requiere normalizar orden/consistencia de nombre.
- `lib/admin/products.ts`: reutilizar/ajustar `listBrandsForSelect` para reflejar marcas vigentes; no cambiar contrato si no es necesario.
- `app/admin/(panel)/products/_components/ProductForm.tsx` y páginas de producto: sin cambio funcional esperado, solo verifican que el nuevo nombre aparezca tras revalidación.
- `tests/admin-brands.test.mjs` (nuevo): unitarias de normalización/validación/duplicados.
- `tests/admin-brands.integration.test.mjs` (nuevo, con DB): bloqueo eliminación con productos, renombre visible en consultas, acceso/acciones sin sesión vía helper de acceso/requireAdmin o prueba de regla de servidor.
- `README.md`, `MEMORY.md`, `specs/012-hu-11-marcas/tasks.md`: actualizar estado real.

## 2. Funciones puras y contratos

Todas las funciones puras reciben datos explícitos; no leen reloj ni env.

- `normalizeBrandName(input: unknown): string`
  - Recorta bordes, colapsa espacios internos a uno.
  - RF-03, RF-04, RF-05.
- `brandNameKey(input: string): string`
  - `normalizeBrandName(...).normalize('NFD').replace(/\p{Diacritic}/gu,'').toLocaleLowerCase('es-CO')`.
  - Para comparación de unicidad RF-05/RNF-02.
- `validateBrandName(input: unknown, existing: Array<{id:string; name:string}>, currentId?: string): {ok:true; data:{name:string; key:string}} | {ok:false; error:string}`
  - Longitud 1-40 tras normalizar.
  - Rechaza vacío/solo espacios.
  - Rechaza duplicado por `brandNameKey`, excluyendo `currentId` en renombre.
  - Mensaje claro; no expone datos sensibles.
- `canDeleteBrand(productCount: number): boolean`
  - `productCount === 0`. RF-06, RF-07.

## 3. Algoritmo (pseudocódigo)

### Listar
1. `requireAdmin()`.
2. `prisma.brand.findMany({ include/orderBy name asc, select id,name,_count:{select:{products:true}} })`.
3. Mapear a `{id,name,productCount}`.

### Crear
1. `requireAdmin()`.
2. `name = normalizeBrandName(formData.name)`.
3. Cargar marcas existentes `{id,name}`.
4. `validateBrandName`; si falla, retornar error de campo.
5. En transacción: revalidar duplicado por key contra marcas actuales; `create`.
6. `revalidatePath('/admin/brands','/admin/products','/admin/products/new','/','/catalogo si aplica')` y rutas necesarias.
7. Retornar éxito.

### Renombrar
1. `requireAdmin()`.
2. Normalizar/validar excluyendo marca actual.
3. Transacción: confirmar existencia; revalidar duplicado por key; `update`.
4. Revalidar vistas admin/productos/catálogo/filtros.
5. Retornar éxito; UI actualiza por revalidación/server action response sin recarga manual.

### Eliminar
1. `requireAdmin()`.
2. Confirmación explícita en UI antes de enviar action.
3. Transacción: leer marca con `_count.products`.
4. Si no existe: error claro.
5. Si `productCount > 0`: error exacto `Mueve sus productos a otra marca antes de eliminarla`.
6. Si `0`: `delete`.
7. Revalidar vistas.

## 4. Interfaz

- Ruta admin: `/admin/brands`.
- Navegación: enlace “Marcas” en `app/admin/(panel)/layout.tsx`.
- Lista: tabla en desktop, tarjetas en móvil; columnas/nodos: nombre, cantidad de productos, acciones renombrar/eliminar.
- Crear: campo nombre + botón guardar.
- Renombrar: acción inline o fila editable con guardar/cancelar.
- Eliminar: botón abre confirmación; si tiene productos, acción deshabilitada o mensaje al intentar; el servidor siempre impone RF-06.
- Feedback: mensajes existentes de admin (`admin-success/admin-error/admin-muted`).

## 5. Decisiones y alternativas

1. **Unicidad sin mayúsculas/tildes en aplicación + verificación transaccional**. Alternativa: extensión Postgres `unaccent`/`citext` o columna normalizada única. Se descarta por ahora porque el esquema no tiene extensiones y agregar migración de extensión/columna requiere validación de entorno Supabase/Neon; la tabla de marcas es pequeña y la verificación en servidor cubre RF-05. Si se observa riesgo real de carrera, se agrega migración con columna `normalizedName` única en una tarea de hardening.
2. **Eliminar físicamente marca sin productos**. Alternativa: soft-delete/desactivar. Se descarta porque RF-07 pide eliminar y no hay historial dependiente obligatorio; marcas con productos se bloquean por RF-06.
3. **Server Actions + `revalidatePath`**. Alternativa: API routes/client fetch. Se descarta por consistencia con panel admin actual y menor superficie.
4. **Conteo incluye activos e inactivos**. Alternativa: solo activos. Se descarta por RF-02 y evita eliminar marca referenciada por producto inactivo.

## 6. Estrategia de tests (`node --test`)

- `tests/admin-brands.test.mjs` (unit, puro): `normalizeBrandName`, `brandNameKey`, `validateBrandName` duplicados con tilde/mayúscula, longitud, vacío, mismo nombre en renombre. Cubre RF-03,04,05.
- `tests/admin-brands.integration.test.mjs` (DB, skip sin `DATABASE_URL`): crear marca, rechazar duplicado normalizado, renombrar, bloquear eliminación con producto activo/inactivo, eliminar sin productos. Cubre RF-02,05,06,07,08 parcial.
- `tests/auth-access.test.mjs` o nuevo `tests/admin-brands-access.test.mjs`: acceso sin sesión a regla de servidor (`requireAdmin`/helper) y que acciones no ejecutan mutación sin admin. Cubre RF-01/RNF-01.
- Regresión: ejecutar suite completa `npm.cmd test`, `npm.cmd run lint`, `npm.cmd run build`.

## 7. Riesgos

- Colisión concurrente en unicidad normalizada sin índice normalizado: baja probabilidad; mitigada con recheck transaccional.
- Revalidación insuficiente: validar manualmente catálogo, filtro y formulario de producto tras renombrar.
- Mensajes/encoding en Windows: mantener textos en UTF-8 y usar el mensaje exacto requerido por HU-11.
