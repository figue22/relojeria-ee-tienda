# Plan 019 — Cuentas admin, imágenes del sitio y fotos en pedidos

Estado: aprobado; implementado; PR #53 abierto con CI en verde, pendiente de revisión/merge

## 1) Resumen técnico

Tres cambios independientes pero entregables en una sola spec: crear/listar cuentas administrativas equivalentes desde el panel, permitir reemplazar tres imágenes decorativas del sitio desde el panel usando el almacenamiento de imágenes ya configurado, y guardar la URL de la imagen del producto en cada ítem de pedido para mostrarla en el detalle administrativo.

No se cambian reglas de precios, stock, estados, entrega, WhatsApp ni checkout. La foto de «Quiénes somos» pasa de ser una constante confirmada a una imagen configurable, por lo que se actualizan las decisiones documentales relacionadas.

## 2) Archivos y responsabilidades

| Archivo | Responsabilidad | RF/RNF |
|---|---|---|
| `prisma/schema.prisma` y migración nueva | Agregar `OrderItem.imageUrl` opcional y modelo de imágenes del sitio con clave única. | RF-07, RF-12, RF-14 |
| `lib/admin/admins.ts` | Normalizar email, validar contraseña, listar admins y crear cuenta con hash. | RF-01–RF-05, RNF-02, RNF-03 |
| `app/admin/(panel)/accounts/**` | Página y acciones para listar/crear cuentas administrativas. | RF-01–RF-05 |
| `app/admin/(panel)/layout.tsx` | Agregar enlaces de navegación a cuentas e imágenes del sitio. | RF-01, RF-07 |
| `lib/site-images.ts` | Claves, valores predeterminados y resolución de imágenes públicas con respaldo. | RF-08, RF-09 |
| `lib/admin/site-images.ts` | Validar clave/imagen y persistir la URL configurada. | RF-07–RF-11 |
| `lib/storage/images.ts` | Reutilizar configuración de carga y agregar carpeta para imágenes del sitio. | RF-07, RNF-04, RNF-05 |
| `app/admin/(panel)/site-images/**` | Formularios de carga para las tres imágenes. | RF-07–RF-11 |
| `app/(store)/page.tsx` | Renderizar imagen configurable del hero del catálogo. | RF-08, RF-13, RNF-06 |
| `components/layout/Footer.tsx` | Renderizar imagen configurable del bloque superior del footer. | RF-08, RNF-06 |
| `app/(store)/quienes-somos/page.tsx` | Renderizar imagen configurable de «Quiénes somos». | RF-08, RNF-06 |
| `lib/orders/create-order.ts` | Seleccionar `Product.imageUrl` y guardarlo en cada `OrderItem`. | RF-12, RF-15 |
| `lib/admin/orders.ts` | Exponer imagen histórica del ítem con respaldo a imagen actual. | RF-13, RF-14 |
| `app/admin/(panel)/orders/[id]/page.tsx` | Mostrar miniatura por producto en cada ítem del pedido. | RF-13 |
| `app/globals.css` | Estilos administrativos y de miniaturas sin romper responsive. | RNF-06 |
| `tests/**` | Pruebas de validación de admins, imágenes del sitio y snapshot de pedido. | RNF-07 |
| `README.md`, `AGENTS.md`, `MEMORY.md`, `docs/**`, `specs/017/**`, `specs/018/**` | Actualizar alcance, decisiones y estado real. | RNF-08 |

## 3) Decisiones técnicas

- **Cuentas equivalentes sin roles (elegida):** todas las cuentas admin tienen las mismas capacidades. *Descartado:* agregar `role`, jerarquía o permisos por dueño, porque no fue pedido y ampliaría el modelo.
- **Gestión de admins en el panel (elegida):** listar y crear desde `/admin`, con `requireAdmin()` en servidor. *Descartado:* solo script con variables de entorno, porque no permite al dueño crear la segunda cuenta fácilmente.
- **Sin eliminar ni cambiar contraseñas (elegido):** se reduce riesgo operativo. *Descartado:* incluir baja/edición de cuentas en este cambio.
- **Modelo `SiteImage` por clave (elegido):** tres filas con claves estables y URL/Present; default en `lib/site-images.ts` si no hay fila. *Descartado:* constantes editables en código, porque exigiría deploy para cada cambio.
- **Carga en carpeta separada del sitio (elegida):** reutiliza el proveedor actual con carpeta `site`; no cambia la carpeta de productos. *Descartado:* mezclar imágenes decorativas con fotos de producto.
- **Textos/overlays fijos (elegido):** solo cambia la imagen. *Descartado:* hacer editable el texto del hero/footer en esta spec.
- **`OrderItem.imageUrl` opcional con fallback (elegido):** pedidos nuevos guardan snapshot; pedidos antiguos muestran la imagen actual del producto. *Descartado:* backfill automático desde Cloudinary, porque no se puede reconstruir con certeza la URL original.
- **Sin nuevas dependencias (elegido):** se reutilizan Prisma, Auth.js, bcrypt, Cloudinary y Next Image. *Descartado:* librería de gestión de usuarios o subidas.

## 4) Algoritmo / pseudocódigo

```text
crear admin:
  valido sesión admin
  normalizo email
  valido email y contraseña
  si email existe: rechazo sin modificar
  hasheo contraseña
  creo Admin con contadores de bloqueo en cero
  revalidate sección de cuentas

guardar imagen del sitio:
  valido sesión admin
  valido clave permitida
  valido archivo JPG/PNG/WebP y tamaño máximo
  subo archivo a carpeta de sitio
  upsert SiteImage por clave con URL y alt
  revalidate rutas públicas y panel

crear pedido:
  al seleccionar variantes incluyo Product.imageUrl
  al crear OrderItem guardo imageUrl junto a unitPrice

ver detalle pedido:
  para cada item:
    uso item.imageUrl si existe
    si no existe: uso Product.imageUrl actual
    muestro miniatura con nombre/color/cantidad/precio
```

## 5) Funciones puras

- `normalizeAdminEmail(email)` y `validateAdminAccount(input, existingEmails)` con resultados deterministas.
- `isAllowedSiteImageKey(key)` y `validateSiteImageFile(file)` sin acceso a red ni base de datos.
- `resolveOrderItemImageUrl(snapshotUrl, currentUrl)` con regla explícita: snapshot primero, actual como respaldo.
- No se introduce dependencia de “hoy” porque ninguna regla depende de fecha actual.

## 6) Interfaz

- Nuevas secciones en el panel: `Cuentas` e `Imágenes del sitio`, visibles solo con sesión admin.
- Formularios con `useFormState`/`useFormStatus`, mensajes `admin-error`/`admin-success` y auto-ocultamiento breve como en marcas.
- Campos de cuenta: email, nombre opcional y contraseña; sin campo de roles.
- Campos de imagen: selector de clave y archivo; se muestra vista previa o URL actual sin secretos.
- Detalle de pedido: miniatura por ítem sin ampliar demasiado el layout en móvil.

## 7) Estrategia de verificación

- Pruebas `node --test` nuevas:
  1. Validación de email duplicado/normalizado y contraseña inválida.
  2. Claves de imagen permitidas y validación de tipo/tamaño.
  3. Resolución de imagen histórica con snapshot y fallback.
  4. Creación de pedido con `imageUrl` en el ítem.
- Pruebas existentes de pedidos, stock, precios históricos y permisos admin deben seguir en verde.
- `npm.cmd run lint`, `npm.cmd run build`, `npm.cmd test`.
- Verificación visual en panel y tienda pública a 360 px y 1280 px: imágenes, formularios y detalle de pedido sin overflow.
- CI con PostgreSQL temporal y `prisma migrate deploy` debe pasar.

## 8) Riesgos y mitigación

- **Múltiples admins estaban fuera del MVP:** se actualiza README/AGENTS/specs affected; no se agrega rol.
- **Foto de «Quiénes somos» antes confirmada:** se documenta el cambio y se conserva el valor actual como default.
- **Cambio de imagen del producto:** se guarda snapshot en pedidos nuevos; pedidos antiguos usan fallback.
- **Fallo de Cloudinary:** se conserva la imagen anterior y se muestra error.
- **Exposición de contraseñas:** nunca se listan, loguean ni devuelven al cliente; solo hash en BD.
- **Pérdida de rendimiento por imágenes remotas:** se usa Next Image y dominio ya permitido.
- **Conflicto de numeración de spec:** HU-28 también usa `019` en otra rama; renumerar una antes de fusionar ambas.

## 9) Fuera de alcance técnico

- Roles, borrado de cuentas, recuperación de contraseñas o auditoría de autor.
- Edición de textos/overlays o carga de imágenes distintas de las tres definidas.
- Cambios en precios, stock, estados, envío, WhatsApp o checkout.
- Despliegue y configuración de hosting.
