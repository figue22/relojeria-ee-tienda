# Relojería EE: tienda en línea



Tienda web para **Relojería EE** (Colombia). El cliente ve el catálogo, arma un carrito y confirma su pedido; el pedido se guarda y se envía por **WhatsApp** al negocio, que coordina el pago con él. El administrador gestiona productos, marcas y pedidos desde un panel propio.



> **Estado:** Sprints 1-5 completados y mergeados en `main` (HU-01 a HU-23 y HU-31). Sprint 6: HU-11, HU-25 (PR #46), HU-26 (PR #47) y HU-27 mergeados; HU-29 (PR #49) mergeada con revisión legal final aprobada. HU-24 descartada por decisión del cliente: Sprint 6 cerrado; Sprint 7 en curso con HU-30 mergeada (PR #51), spec 018 mergeada (PR #52), spec 019 mergeada (PR #53, CI en verde) y spec 020 mergeada (PR #54, CI en verde, lint/build/207 pruebas y QA visual 360/1280); HU-28 pendiente de despliegue.


 

## Alcance del MVP

 

**Cliente**

- Catálogo de unos 170 relojes de 16 marcas, con paginación, búsqueda y filtro por marca y color.

- Detalle de producto con selector de color y disponibilidad de cada color.

- Carrito y checkout con datos de envío. Formas de entrega: recogida en el local, domicilio propio (Chinchiná, Manizales, Villamaría) o envío a otra ciudad con Interrapidísimo.

- Al confirmar, el pedido se guarda y se abre WhatsApp con el resumen listo para enviar al negocio.

- Páginas «Quiénes somos» y legales (garantía, términos y datos personales).

**Administrador**

- Inicio de sesión seguro.

- Crear, editar y eliminar (desactivar) productos con imagen, marca y colores con su stock.

- Gestionar marcas.

- Ver pedidos, el tiempo restante para pagar (3 horas) y cambiar su estado. HU-25 agrega el registro de guía solo para Interrapidísimo (la entrega elegida por el cliente no se cambia), un enlace de WhatsApp prellenado que permanece mientras el pedido esté enviado y correo best-effort cuando haya remitente verificado.

- Crear cuentas administrativas equivalentes desde `/admin/accounts` (sin roles ni registro público) y reemplazar las tres imágenes del sitio desde `/admin/site-images` conservando los valores predeterminados.

- Ver en cada pedido la imagen histórica del producto; si el pedido es anterior al cambio, se usa la imagen actual del producto como respaldo sin modificar el pedido.

**Fuera del MVP:** pasarela de pagos en línea, cuentas de clientes, cupones, reseñas, facturación electrónica, mensajes automáticos con la API de WhatsApp Business, roles/permisos distintos entre administradores.

 

## Stack

 

| Componente | Tecnología |

|---|---|

| Aplicación | Next.js (App Router) con TypeScript |

| Base de datos | PostgreSQL con Prisma (Supabase o Neon) |

| Autenticación del administrador | Auth.js |

| Imágenes | Cloudinary o Supabase Storage; `heic-to` en el navegador para fotos HEIC/HEIF del iPhone |

| Correos de respaldo | Resend |

| Hosting | Netlify plan gratuito (decisión del cliente; sustituye la recomendación previa de Vercel Pro), URL HTTPS sin dominio propio |

| Calidad | ESLint, pruebas automáticas y GitHub Actions |

 

## Requisitos previos

 

- Node.js (versión LTS vigente) y npm

- Git

- Una base de datos PostgreSQL (local o en la nube)

- Cuentas de Cloudinary (o Supabase Storage) y Resend para probar imágenes y correos

## Puesta en marcha



```bash

git clone <URL-DEL-REPOSITORIO>

cd <NOMBRE-DEL-REPOSITORIO>

npm install

cp .env.example .env        # completar las variables (ver abajo)

npx prisma migrate dev      # crea/aplica las tablas

npx prisma db seed          # carga productos de ejemplo

npm run dev                 # http://localhost:3000

```



Comando único para correr la aplicación en local (tras instalar dependencias y configurar `.env`): `npm run dev`.



El seed carga marcas y productos de ejemplo (activos e inactivos, con colores y stock) suficientes para probar el catálogo y la paginación (“Ver más”). Para recrear la base de datos desde cero y volver a cargar datos de ejemplo: `npx prisma migrate reset`.



Scripts disponibles en `package.json`: `dev`, `build`, `start`, `lint`, `test` (`node --test`, ejecución serial), `admin:create` (crea/actualiza el administrador inicial) y `products:backfill-colors` (asigna color "Único" con stock 0 a productos sin colores; idempotente, HU-31/RF-03). Para entornos existentes con productos sin colores, ejecutar tras aplicar migraciones: `npm run products:backfill-colors`.

CI (`.github/workflows/ci.yml`) usa Node 24, levanta PostgreSQL temporal, aplica `npx prisma migrate deploy` y ejecuta `lint`, `build` y `test` en cada push/PR. Las pruebas de integración se omiten explícitamente solo cuando no hay `DATABASE_URL`; en CI deben aparecer siempre ejecutadas. Ver inventario y resultado en `docs/plan-de-pruebas.md`.

 


## Estado funcional (Sprint 5 - HU-20/HU-23; Sprint 6 - HU-11/HU-26/HU-27/HU-29; specs 019 y 020)

- **Confirmación de pedido (HU-20)**: tras crear el pedido, el sistema crea una sesión de confirmación opaca en cookie `HttpOnly` (`Secure` en producción, `SameSite=Lax`, expiración corta) y redirige a `/pedido/confirmacion` (URL limpia, sin token). Muestra nº pedido, resumen (productos/envío/total), hora límite de pago, botón “Enviar pedido por WhatsApp” (mismo mensaje HU-18 vía endpoint servidor), “Cómo sigue” y “Volver al catálogo”. Si envío por confirmar, lo indica; si cancelado, muestra “Este pedido fue cancelado”. Si no hay sesión activa/expiró u otro navegador, muestra confirmación no disponible sin filtrar datos. No expone teléfono/dirección completos ni PII en HTML.
- **Correo de respaldo admin (HU-23)**: al guardar pedido se envía correo best-effort a ADMIN_NOTIFICATION_EMAIL vía RESEND_API_KEY con nº, cliente, teléfono, entrega, productos, total y enlace /admin/pedidos/[id]. Si falla o faltan env vars, el pedido no se afecta y se registra warning sin PII.
- **Páginas legales (HU-29)**: `/legales` publica garantía, términos, tratamiento de datos personales y devoluciones desde `lib/legal-content.ts`, con anclas y última actualización. El checkout enlaza la casilla de datos a `/legales#datos-personales`. La redacción de términos y privacidad usa como referencia Ley 1480/2011 y Ley 1581/2012; la revisión legal final fue aprobada por el cliente.
- **Cuentas, imágenes del sitio y fotos en pedidos (spec 019)**: `/admin/accounts` lista y crea cuentas administrativas equivalentes con contraseña cifrada; `/admin/site-images` reemplaza el hero del catálogo, el bloque superior del footer y la foto de «Quiénes somos» mediante Cloudinary, conservando la imagen anterior ante validación fallida o error de carga; el catálogo, el footer y «Quiénes somos» leen la imagen configurada con respaldo en `lib/site-images.ts`; cada `OrderItem` guarda `imageUrl` y el detalle admin muestra esa foto histórica con respaldo a la imagen actual.
- **Fotos de iPhone en el panel (spec 020)**: los formularios de producto e imágenes del sitio aceptan HEIC/HEIF, convierten y redimensionan en el navegador antes de enviar (1600 px para producto, 2000 px para sitio), muestran la imagen preparada y permiten configurar el iPhone en JPEG compatible si la conversión falla; el servidor valida el archivo resultante hasta 4 MB.
## Variables de entorno

 

Copia `.env.example` a `.env`. **Nunca subas `.env` al repositorio.**

 

| Variable | Para qué sirve |

|---|---|

| `DATABASE_URL` | Conexión a PostgreSQL |

| `AUTH_SECRET` | Secreto de Auth.js para las sesiones |

| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Credenciales usadas por `npm run admin:create` para crear el administrador inicial; no se configuran en Netlify; las cuentas adicionales se gestionan desde `/admin/accounts` (no se versionan) |

| `ADMIN_NAME` | Nombre opcional del administrador inicial usado por `npm run admin:create` |

| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Número del negocio que recibe los pedidos, en formato internacional (57 + 10 dígitos) |

| `PAYMENT_TIMEOUT_HOURS` | Horas que tiene el cliente para pagar (3) |

| `NEXT_PUBLIC_BASE_URL`, `NEXTAUTH_URL` | URL HTTPS pública de Netlify; `NEXT_PUBLIC_*` se incorpora durante el build y requiere un nuevo deploy si cambia |

| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Subida de imágenes |

| `RESEND_API_KEY` | Envío de correos |

| `ADMIN_NOTIFICATION_EMAIL` | Correo que recibe el aviso de respaldo de cada pedido nuevo |

| `CUSTOMER_EMAIL_FROM` | Remitente verificado opcional para correos al cliente (HU-25); sin él, WhatsApp es el canal operativo |



## Acceso y cuentas de administrador (HU-07, spec 019)



1. Configura `AUTH_SECRET`, `ADMIN_EMAIL` y `ADMIN_PASSWORD` en `.env`.

2. Crea o actualiza el administrador inicial: `npm run admin:create` (no hay registro público).

3. Inicia sesión en `/admin/login`; el panel `/admin` requiere sesión válida y permite cerrar sesión con «Salir».

4. Seguridad: la sesión expira tras 10 minutos de inactividad y se informa al usuario al requerir nuevo inicio de sesión. Tras 5 intentos fallidos se aplica un bloqueo temporal de 30 minutos con mensaje específico. Si las credenciales son incorrectas (correo o contraseña), el mensaje es genérico sin indicar cuál dato falló. Las credenciales se validan en servidor.

5. Desde `/admin/accounts` se listan y crean cuentas equivalentes (email, nombre opcional y contraseña mínima de 8 caracteres); no hay roles, borrado ni cambio de contraseñas de terceros. Desde `/admin/site-images` se reemplazan las tres imágenes decorativas con JPG/PNG/WebP o fotos HEIC del iPhone convertidas en el navegador, de hasta 4 MB; si falla la carga se conserva la imagen anterior y se muestra un mensaje sin secretos.



## Gestión de productos en el panel (HU-08, HU-09, HU-10, HU-12, HU-31)



- Requiere `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` y `CLOUDINARY_API_SECRET` configuradas en `.env` (no versionar secretos).

- Con sesión de administrador, gestiona productos desde `/admin/products` (listado con búsqueda/paginación, foto, nombre, marca, precio, stock total, colores con su stock y estado Activo/Inactivo): crear en `/admin/products/new` y editar en `/admin/products/[id]/edit` (nombre, descripción, precio COP entero > 0, marca, imagen JPG/PNG/WebP o foto HEIC del iPhone convertida en el navegador, máx. 4 MB con vista previa, colores con nombre y stock entero ≥ 0, y casilla “Visible en la tienda”). Un producto activo debe tener al menos un color y no se permiten nombres de color duplicados en el mismo producto; los colores con pedidos asociados no se pueden quitar (solo se puede dejar su stock en 0).

- Visibilidad y stock: “Quitar de la tienda” solicita confirmación y desactiva el producto sin borrarlo ni afectar pedidos anteriores; “Activar” lo reactiva sin confirmación. Los productos inactivos no aparecen en catálogo/búsqueda y su detalle responde como no encontrado. Los cambios de datos, stock y visibilidad se reflejan en la tienda.

- La imagen se sube al servicio de almacenamiento y en BD se guarda solo la URL; al editar sin nueva imagen se conserva la anterior. Para entornos existentes con productos sin colores, ejecutar tras aplicar migraciones: `npm run products:backfill-colors` (idempotente).

 

## Estructura propuesta

 

```

app/          Páginas y rutas (tienda y panel /admin)

components/   Componentes de interfaz

lib/          Lógica compartida (precios, stock, mensaje de WhatsApp, correos)

prisma/       Esquema, migraciones y datos de ejemplo

tests/        Pruebas automáticas

docs/         Documentación del proyecto

public/       Archivos estáticos

```

 

## Modelo de datos (resumen)

 

`Marca` 1—N `Producto` 1—N `Color` (con su stock) 1—N `ÍtemPedido` N—1 `Pedido`. Además, `Administrador`.

 

- El ítem del pedido guarda el **precio del momento de la compra**.

- Los productos se **desactivan**, no se borran, para no romper el historial.

- El stock se descuenta del color elegido al crear el pedido y se repone si se cancela.

## Flujo del pedido

 

1. El cliente confirma. El servidor recalcula precios y total desde la base de datos y revisa el stock.

2. Se guarda el pedido como **pendiente de pago** y se avisa por correo al administrador.

3. Se abre WhatsApp con el resumen del pedido.

4. El negocio acuerda el pago y el administrador marca el pedido como **pagado**.

5. Estados: pendiente de pago → pagado → en preparación → enviado → entregado. A las 3 horas sin pago, el administrador lo cancela y se repone el stock.

## Flujo de trabajo

 

**Ramas**

- `main`: siempre estable; no se hacen commits directos, solo se actualiza con Pull Request (acuerdo del equipo, sin protección técnica en GitHub Free).

- `feat/HU-XX-descripcion`: una rama por historia (por ejemplo, `feat/HU-04-catalogo`).

- `fix/descripcion`: correcciones.

**Commits** (formato Conventional Commits)

 

```

feat(catalogo): agrega paginación

fix(checkout): corrige el cálculo del envío a Villamaría

docs: actualiza el README

```

 

**Pull Requests:** describen la historia, enlazan su ID (HU-XX) y se fusionan solo si el CI pasa con lint, build y suite completa de pruebas.

 

**Definición de «Hecho»:** cumple los criterios de aceptación, está revisada y fusionada, tiene pruebas donde hay lógica crítica (precios, stock, permisos), funciona en celular y escritorio, no expone secretos y está desplegada y verificada en pruebas.

 

## Despliegue (HU-28, spec 021)

- Plataforma: Netlify en plan gratuito, por decisión del cliente. Sustituye la recomendación previa de Vercel Pro para uso comercial; las condiciones y límites del plan deben revisarse antes de agotarlos.
- Dirección pública: `https://relojeria-ee-tienda.netlify.app`. No se compra ni configura dominio propio.
- Repositorio y rama: el sitio se conecta a `figue22/relojeria-ee-tienda` y publica desde `main`. Netlify detecta Next.js; no se requiere `netlify.toml`.
- Variables: se configuran solo en el panel de Netlify. Son obligatorias `DATABASE_URL`, `AUTH_SECRET`, `NEXT_PUBLIC_WHATSAPP_NUMBER`, `PAYMENT_TIMEOUT_HOURS`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `RESEND_API_KEY`, `ADMIN_NOTIFICATION_EMAIL`, `NEXT_PUBLIC_BASE_URL` y `NEXTAUTH_URL`. Opcionales: `CUSTOMER_EMAIL_FROM`, `RATE_LIMIT_HASH_SECRET` y `ADMIN_NAME`. Nunca se versionan.
- Antes del primer deploy: ejecutar `npx prisma migrate deploy` contra la base de datos de producción, verificar `npx prisma migrate status` sin pendientes, confirmar dos cuentas administrativas y tres imágenes del sitio, y no ejecutar seed. El catálogo queda vacío para que el cliente cargue el suyo.
- Correo y legal: el destinatario de avisos admin usa la cuenta Resend del cliente. Los textos legales de garantía, términos, datos personales y devoluciones están revisados y aprobados.
- Encabezados: `next.config.mjs` publica HSTS, `X-Content-Type-Options`, `X-Frame-Options` y `Referrer-Policy` para rutas y funciones de Next.js en Netlify; `public/_headers` queda como referencia para archivos estáticos. Verificados en el deploy `6b087dced4fc0812f416ab7c` sobre la URL real.
- Verificación mínima completada el 2026-11-26: CI en verde, HTTPS, rutas públicas, login admin, pedido controlado con enlace `wa.me`, transiciones de estado y limpieza del pedido/producto/marca de prueba; catálogo y pedidos quedaron vacíos. La URL real y la evidencia se registran en `docs/plan-de-pruebas.md`.
- Reversión: ante un deploy fallido, publicar un deploy anterior de Netlify o revertir el commit y volver a publicar desde `main`. Para datos, restaurar el backup de la base de datos; no ejecutar `prisma migrate reset` en producción.

## Plan de sprints (2 semanas cada uno)

 

| Sprint | Objetivo | Historias |

|---|---|---|

| 0 | Preparación: documentos, wireframes, cuentas | n/a |

| 1 | Base técnica y catálogo visible | HU-01, 02, 03, 04 |

| 2 | Panel: acceso y publicación de productos; detalle con colores | HU-05, 07, 08, 09 |

| 3 | Stock por color y carrito | HU-10, 12, 31, 13, 14 |

| 4 | Búsqueda, checkout y envío por WhatsApp | HU-06, 15, 16, 17, 18 |

| 5 | Confirmación y gestión de pedidos | HU-19, 20, 21, 22, 23 |

| 6 | Correos, marcas, pruebas y textos legales | HU-24 descartada; 25, 11, 26, 27, 29 |

| 7 | Salida a producción y «Quiénes somos» | HU-28, 30 |

 

El backlog completo está en el documento de proyecto, y las pantallas (móvil y web) en el diseño del Sprint 0.

 

## Seguridad

- Los secretos van solo en variables de entorno, nunca en el código. Ver `.env.example`.
- Contraseñas cifradas, rutas de `/admin` protegidas y validación de todas las entradas en servidor.
- La tienda no recibe ni guarda datos de tarjetas.
- Subida de imágenes limitada a JPG, PNG, WebP o HEIC/HEIF del iPhone convertido en el navegador, con tamaño máximo de 4 MB validado en servidor.
- Creación de pedidos limitada a 5 por hora por IP (ventana rodante, sin IP en texto plano).
- Checklist y evidencia: `docs/seguridad.md` (HU-27).

## Licencia

 

Proyecto privado. Todos los derechos reservados por Relojería EE. 

 


