# Spec 019 — Cuentas admin, imágenes del sitio y fotos en pedidos

Estado: aprobada; implementada; PR #53 abierto con CI en verde, pendiente de revisión/merge

## Contexto y objetivo

Antes del despliegue de HU-28, el cliente pidió tres cambios: la tienda tiene dos dueños y necesita otra cuenta de administrador; el administrador debe poder cambiar las imágenes decorativas del sitio; y al revisar cada pedido debe ver la imagen de cada producto.

Las cuentas de administrador serán equivalentes: no se piden roles ni permisos distintos. Las imágenes editables son las tres ubicadas entre la cabecera y el pie visual de la tienda: hero del catálogo, bloque superior del footer y foto principal de «Quiénes somos». La foto de «Quiénes somos» estaba confirmada en HU-30, por lo que este cambio ajusta esa decisión documental.

Para que el detalle de pedidos sea confiable, la imagen del producto debe guardarse como parte del pedido al momento de la compra, de modo que un cambio posterior de foto del producto no altere pedidos anteriores.

## Usuarios

- Dueño/administrador: inicia sesión, crea otra cuenta para el segundo dueño, cambia imágenes del sitio y revisa pedidos con sus fotos.
- Segundo dueño: inicia sesión con su propia cuenta y tiene las mismas funciones administrativas.
- Cliente/visitante: ve las imágenes configuradas sin errores en móvil y escritorio.
- Equipo de soporte: identifica visualmente los productos de un pedido al revisarlo.

## Historias de usuario

- HU-32. Como dueño, quiero crear una segunda cuenta de administrador para que el otro dueño también pueda gestionar la tienda.
- HU-33. Como administrador, quiero cambiar las imágenes principales del sitio desde el panel para actualizar la presentación sin tocar código.
- HU-34. Como administrador, quiero ver la imagen de cada producto en el detalle del pedido para reconocer los artículos con rapidez.
- HU-34a. Como equipo, quiero que la imagen mostrada en un pedido sea la del momento de la compra para que cambios posteriores no alteren el historial.

## Definiciones

- **Cuenta administrativa equivalente:** cuenta con email y contraseña que permite acceder al mismo panel y funciones; no hay roles ni jerarquía.
- **Imágenes del sitio:** hero del catálogo, bloque superior del footer y foto principal de «Quiénes somos».
- **Imagen histórica del pedido:** URL de la imagen del producto guardada junto al ítem cuando se crea el pedido.
- **Carga de imagen:** reemplazo del archivo en el almacenamiento de imágenes ya aprobado del proyecto; no es edición de código.

## Requisitos funcionales

- **RF-01:** CUANDO un administrador abre la sección de cuentas, EL SISTEMA lista todas las cuentas administrativas con email, nombre y fecha de creación, sin mostrar contraseñas.
- **RF-02:** CUANDO un administrador crea una cuenta nueva, EL SISTEMA valida que el email sea único y la contraseña cumpla el mínimo definido, y guarda la contraseña cifrada.
- **RF-03:** CUANDO se crea una cuenta nueva, EL SISTEMA inicializa sus intentos fallidos y bloqueo en el mismo estado que una cuenta inicial.
- **RF-04:** SI el email ya existe, ENTONCES EL SISTEMA rechaza la creación con un mensaje claro y no modifica la cuenta existente.
- **RF-05:** SI una acción de gestión de cuentas se ejecuta sin sesión administrativa válida, ENTONCES EL SISTEMA la rechaza.
- **RF-06:** EL SISTEMA no permite cambiar contraseñas de otras cuentas, eliminar cuentas ni asignar roles en este cambio.
- **RF-07:** CUANDO un administrador guarda una imagen del sitio, EL SISTEMA valida el archivo, lo carga en el almacenamiento aprobado y actualiza la imagen pública correspondiente.
- **RF-08:** EL SISTEMA permite editar exactamente tres imágenes: hero del catálogo, bloque superior del footer y foto principal de «Quiénes somos».
- **RF-09:** MIENTRAS una imagen no haya sido reemplazada, EL SISTEMA conserva la imagen actual como valor predeterminado.
- **RF-10:** CUANDO un administrador intenta cargar un archivo no permitido o mayor al límite vigente, EL SISTEMA rechaza la carga y conserva la imagen anterior.
- **RF-11:** CUANDO falla la carga de una imagen, EL SISTEMA conserva la configuración anterior y muestra un mensaje de error sin exponer secretos.
- **RF-12:** CUANDO se crea un pedido, EL SISTEMA guarda la URL de la imagen de cada producto junto a su ítem.
- **RF-13:** CUANDO un administrador abre el detalle de un pedido, EL SISTEMA muestra la imagen histórica de cada producto junto a nombre, color, cantidad y precio unitario.
- **RF-14:** SI un pedido antiguo no tiene imagen histórica guardada, ENTONCES EL SISTEMA muestra la imagen actual del producto como respaldo sin modificar el pedido.
- **RF-15:** CUANDO cambia la imagen de un producto, EL SISTEMA mantiene sin cambios la imagen mostrada en pedidos creados antes del cambio.
- **RF-16:** EL SISTEMA mantiene sin cambios textos de cabecera, overlays, precios, stock, estados, entrega, WhatsApp y consentimiento del checkout.

## Requisitos no funcionales

- **RNF-01:** La interfaz y los mensajes de gestión administrativa siguen en español de Colombia.
- **RNF-02:** Toda acción administrativa nueva valida sesión en servidor antes de mutar datos.
- **RNF-03:** No se registran contraseñas, tokens ni URLs con secretos en logs, correos ni documentación.
- **RNF-04:** La carga de imágenes reutiliza las reglas vigentes de tipos permitidos y tamaño máximo.
- **RNF-05:** No se agregan servicios nuevos; se usa el almacenamiento de imágenes ya aprobado.
- **RNF-06:** Las imágenes configuradas se muestran sin desbordamiento horizontal desde 360 px hasta escritorio.
- **RNF-07:** La lógica crítica de credenciales, imágenes e ítems de pedido cuenta con pruebas automatizadas.
- **RNF-08:** README, AGENTS, planeación y specs afectadas se actualizan para reflejar que ahora hay cuentas administrativas múltiples, imágenes editables y foto histórica por pedido.
- **RNF-09:** No se modifica el despliegue de HU-28; este cambio debe resolverse antes de publicarlo o incorporarse en un despliegue posterior según decisión del equipo.

## Casos límite

- Dos correos que difieran solo en mayúsculas se tratan como el mismo email.
- Una contraseña vacía o demasiado corta impide crear la cuenta.
- Un archivo JPG, PNG o WebP dentro del límite se carga correctamente; un tipo distinto o un archivo mayor se rechaza.
- El proveedor de imágenes falla: se conserva la imagen previa y el sitio sigue funcionando con ella.
- Un pedido creado antes de este cambio no tiene imagen histórica: se usa la imagen actual del producto como respaldo.
- Un producto deja de estar activo: el pedido conserva y muestra la imagen histórica guardada.
- Dos administradores pueden iniciar sesión al mismo tiempo con bloqueos independientes.
- La imagen de «Quiénes somos» deja de ser fija; la documentación de HU-30 debe reflejarla como configurable.

## Fuera de alcance

- Roles, permisos distintos, jerarquía entre dueños o auditoría de qué administrador hizo cada acción.
- Cambiar o recuperar contraseñas desde el panel.
- Eliminar o desactivar cuentas administrativas.
- Agregar imágenes nuevas distintas de las tres definidas.
- Editar textos o overlays de las imágenes.
- Cambiar imágenes de pedidos anteriores.
- Pasarela de pagos, cuentas de clientes, cupones, reseñas o facturación.
- Despliegue a producción, dominio propio o plan de hosting.
- Cambios en vencimiento de pedidos, cancelación automática o reposición manual vigente.

## Criterios de finalización

- Spec 019 aprobada, con plan y tareas creados y aprobados.
- Dos cuentas administrativas pueden existir e iniciar sesión con permisos equivalentes.
- El panel permite listar y crear cuentas administrativas sin mostrar contraseñas ni permitir eliminación/roles.
- El panel permite reemplazar las tres imágenes del sitio con carga válida y conserva la anterior ante fallos.
- El detalle de pedidos muestra la imagen histórica de cada producto, con respaldo para pedidos antiguos.
- Pruebas automatizadas relevantes, lint y build en verde; migración aplicada en entornos existentes.
- Documentación de planeación, README, AGENTS, MEMORY y specs 017/018 actualizada según corresponda.
- Verificación visual en 360 px y escritorio sin desbordamiento.
- PR revisado y mergeado a `main`.

## Dudas abiertas

- Ninguna.
