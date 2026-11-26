# Spec 017 — HU-30: Página «Quiénes somos»

Estado: aprobada; implementada; pendiente de PR/merge.

## Contexto y objetivo

`lib/site.ts` ya publica el enlace `/quienes-somos` en la navegación, pero la ruta no existe. La planeación define HU-30 como la página donde el cliente ve la presentación del negocio, ubicación, horario y contacto para confiar antes de comprar.

La pantalla 13 del Sprint 0 y los mockups WEB 06/MÓVIL 06 describen además foto del establecimiento, tarjeta «Cómo recibes tu pedido», WhatsApp, Facebook e Instagram. Los textos legales ya fueron cubiertos por HU-29 y no se rehacen aquí.

## Usuarios

- Cliente: quiere conocer el negocio, la ubicación, el horario y cómo recibirá su pedido antes de comprar.
- Dueño del negocio: quiere publicar información de confianza sin depender de otro canal.
- Visitante móvil: necesita la misma información y acciones principales desde 360 px.

## Historia de usuario

- HU-30. Como cliente, quiero ver una página «Quiénes somos» con la información, ubicación y contacto del negocio para confiar en la tienda antes de comprar.
- RF-15. El sistema muestra una página «Quiénes somos» con la presentación del negocio, ubicación, horario y contacto.

## Definiciones

- **Datos definitivos:** dirección, horario y texto de presentación entregados por el negocio.
- **Datos disponibles:** nombre, WhatsApp `301 413 3930`, Facebook «La Relojería EE» con URL confirmada e Instagram `@larelojeria.ee`.
- **Foto del establecimiento:** imagen `public/images/QuienesSomos.jpeg`, confirmada por el negocio.

## Requisitos funcionales

- **RF-01:** EL SISTEMA muestra la ruta `/quienes-somos` con el título «Quiénes somos» y el enlace de navegación existente deja de apuntar a una ruta inexistente.
- **RF-02:** SI el negocio confirma la foto, ENTONCES EL SISTEMA muestra `public/images/QuienesSomos.jpeg` con texto alternativo descriptivo y dimensiones que preserven su proporción.
- **RF-03:** LA PÁGINA muestra un texto de presentación del negocio con los datos definitivos aprobados.
- **RF-04:** LA PÁGINA muestra una tarjeta «Visítanos» con dirección y horario obtenidos de una fuente única de contenido.
- **RF-05:** LA PÁGINA muestra una tarjeta «Cómo recibes tu pedido» con recogida en el local sin costo, domicilio en Chinchiná sin costo, Manizales $6.000, Villamaría $5.000 y envío a otras ciudades por Interrapidísimo con costo por confirmar.
- **RF-06:** LA PÁGINA muestra como contacto el WhatsApp del negocio, Facebook e Instagram usando `lib/site.ts` como fuente única.
- **RF-07:** LA PÁGINA ofrece los botones «Escribir por WhatsApp» y «Ver catálogo»; el primero abre `wa.me` con el número configurado y el segundo vuelve a `/`.
- **RF-08:** EL SISTEMA mantiene el mismo pie de página del resto de la tienda; no se duplican datos de contacto en el JSX.
- **RF-09:** LA PÁGINA es legible y usable desde 360 px, tablet y escritorio sin ocultar acciones principales.
- **RF-10:** CUANDO falte un dato definitivo, ENTONCES EL SISTEMA NO lo publica como definitivo y la HU permanece pendiente de cierre.

## Requisitos no funcionales

- **RNF-01:** La UI usa español de Colombia y el tono sobrio/elegante existente, con dorado solo para elementos destacados.
- **RNF-02:** No se agregan dependencias, CMS ni servicios nuevos.
- **RNF-03:** No se incluyen secretos ni datos personales reales; solo datos públicos del negocio.
- **RNF-04:** Se reutilizan estilos, componentes y fuentes de datos existentes.
- **RNF-05:** Las imágenes son locales, optimizadas y tienen dimensiones o estilos que evitan saltos de layout y warnings.

## Casos límite

- Si en el futuro cambia dirección, horario o presentación, se actualiza la fuente única y se registra el cambio antes de publicar.
- Si la foto deja de corresponder al establecimiento, se reemplaza por una imagen confirmada antes de cerrar la HU.
- Si cambia la URL de Facebook, se actualiza `lib/site.ts` y las pruebas de contenido.
- El cliente llega desde móvil: la foto, la presentación, la tarjeta de entrega, el contacto y los botones siguen accesibles sin scroll horizontal.
- Interrapidísimo: no se publica un costo fijo porque sigue «por confirmar».

## Fuera de alcance

- HU-28: salida a producción, cuentas, secretos y checklist de despliegue.
- HU-24: correo de confirmación al crear pedido; fue descartada.
- Revisión final de los textos legales de HU-29.
- Nuevas fotos, logo, redes sociales o datos de contacto no confirmados por el negocio.
- Cambios en precios, stock, checkout, pedidos o WhatsApp transaccional.

## Contenido aprobado

- **Dirección:** Carrera 9 bis #12-11 central - Chinchiná Caldas.
- **Horario:** De lunes a sábado de 9:00 a. m. a 9:00 p. m.
- **Presentación:**
  1. La Relojería EE es una bodega mayorista especializada en relojería y gorras de alta calidad, creada por dos emprendedores de Chinchiná, Caldas.
  2. Esta bodega nace con la intención de ofrecer productos que combinen estilo, calidad y buenos precios, brindando a nuestros clientes la oportunidad de vestir bien, expresar su personalidad y encontrar accesorios que complementen su estilo.
  3. Pero nuestro propósito va más allá de vender. Queremos convertirnos en un aliado para quienes sueñan con emprender, ofreciendo oportunidades de negocio, productos de calidad y precios mayoristas que les permitan iniciar, fortalecer y hacer crecer sus propios proyectos.
- **Foto:** `public/images/QuienesSomos.jpeg`, confirmada por el negocio.
- **Facebook:** https://www.facebook.com/profile.php?id=61590861265743, «La Relojería EE».

## Criterios de finalización

- Plan y tareas 017 creados y aprobados.
- `/quienes-somos` existe y muestra presentación, foto confirmada, visítanos, cómo recibes tu pedido, contacto y botones.
- Navegación y pie de página usan los mismos datos públicos del negocio.
- No queda texto de prueba en `lib/site.ts`.
- Verificación visual en 360 px, tablet y escritorio.
- `npm.cmd run lint`, `npm.cmd run build` y `npm.cmd test` en verde.
- README, AGENTS, MEMORY y documentación afectada actualizados.
- PR revisado y mergeado a `main`.

## Decisiones aprobadas

- Publicar la dirección, el horario y la presentación entregados por el negocio.
- Usar `public/images/QuienesSomos.jpeg` como foto principal.
- Usar la URL confirmada de Facebook y conservar el WhatsApp y el Instagram vigentes.
- Una sola página `/quienes-somos`, sin CMS ni rutas adicionales.

## Actualización por spec 019 (2026-11-25)

- Los requisitos y criterios anteriores se conservan como registro histórico de HU-30; no se reescribe la decisión original.
- La foto principal dejó de ser fija: ahora se resuelve desde `SiteImage` con clave `aboutHero`, administrable en `/admin/site-images`. `public/images/QuienesSomos.jpeg` permanece como valor predeterminado y respaldo.
- Dirección, horario, presentación, Facebook, Instagram, WhatsApp, tarjeta de entrega y botones siguen rigiéndose por esta spec.
