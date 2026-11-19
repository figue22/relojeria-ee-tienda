# Spec 001 — Sprint 1: Base técnica y catálogo visible

Estado: implementada

## Contexto y objetivo
Preparar la base del proyecto y entregar un catálogo público navegable con datos de ejemplo, para que el cliente pueda ver productos activos en celular y escritorio. Cubre HU-01, HU-02, HU-03 y HU-04 del backlog (v0.5). Existen mockups de referencia (móvil/web) provistos por el cliente para guiar la UI.

## Usuarios
- Visitante/cliente: consulta el catálogo sin autenticación.
- Administrador del negocio: beneficiario indirecto (base que permitirá gestionar el catálogo en sprints posteriores).
- Equipo de desarrollo: puede ejecutar, versionar y verificar el proyecto de forma ordenada.

## Historias de usuario
- HU-01. Como desarrollador, quiero un repositorio, entorno y CI básico configurados para trabajar de forma ordenada.
- HU-02. Como desarrollador, quiero el modelo de datos y las migraciones para guardar marcas, productos, colores con stock, pedidos, ítems de pedido y administradores.
- HU-03. Como visitante, quiero una estructura de página clara y adaptable a celular para navegar la tienda.
- HU-04. Como cliente, quiero ver el catálogo de productos con paginación (“Ver más”) para conocer lo que se vende.

## Definiciones
- **Producto activo:** producto marcado como visible en el catálogo; los inactivos no se muestran.
- **Variante/color:** cada producto tiene uno o más colores y cada color tiene su propio stock.

## Requisitos funcionales
- RF-01 (HU-01): EL SISTEMA (entorno de desarrollo) permite iniciar la aplicación localmente con un único comando documentado.
- RF-02 (HU-01): EL PROCESO de integración continua ejecuta verificación de estilo/lint y compilación en cada push y en cada pull request hacia la rama principal.
- RF-03 (HU-01): EL EQUIPO integra cambios a la rama principal únicamente mediante solicitud de integración revisable (Pull Request), según convención acordada.
- RF-04 (HU-02): EL SISTEMA persiste las entidades Marca, Producto, Color (con stock), Pedido, ÍtemPedido y Administrador con sus relaciones.
- RF-05 (HU-02): EL SISTEMA aplica las migraciones del modelo de datos desde una base vacía sin errores.
- RF-06 (HU-02): EL SISTEMA dispone de un mecanismo para cargar datos de ejemplo (marcas y productos con colores/stock) en la base de datos.
- RF-07 (HU-02): CUANDO se registra un ítem de pedido, EL SISTEMA almacena el precio unitario vigente en ese momento.
- RF-08 (HU-03): EL SISTEMA muestra en todas las páginas públicas un encabezado con identidad/logo, navegación y acceso al carrito, y un pie de página con datos de contacto de prueba (nombre del negocio, enlaces a redes y dirección) reemplazables posteriormente por el cliente.
- RF-09 (HU-03): MIENTRAS el ancho de pantalla sea de 360 px o mayor, EL SISTEMA presenta la estructura de página sin desbordes ni pérdida de acceso a navegación y carrito.
- RF-10 (HU-04): EL SISTEMA muestra en el catálogo únicamente productos activos, con imagen, nombre y precio formateado en pesos colombianos (COP), obtenidos exclusivamente desde la base de datos.
- RF-11 (HU-04): CUANDO el visitante solicita ver más resultados, EL SISTEMA carga o revela el siguiente bloque de productos desde la base de datos (paginación progresiva con “Ver más”) sin duplicados.
- RF-12 (HU-04): SI no existen productos activos para mostrar, ENTONCES EL SISTEMA presenta un mensaje claro indicando que no hay productos disponibles.
- RF-13 (HU-04): EL SISTEMA entrega imágenes del catálogo optimizadas para carga en web móvil.

## Requisitos no funcionales
- RNF-01: Los secretos y credenciales se gestionan fuera del repositorio (no versionados).
- RNF-02: Las páginas del catálogo mantienen tiempos de carga adecuados en conexión móvil normal mediante imágenes optimizadas (criterio de referencia del MVP: < 3 s).
- RNF-03: El alcance se limita a HU-01–HU-04; no se implementan funcionalidades de sprints posteriores.

## Casos límite
- Catálogo vacío: se muestra mensaje claro (RF-12).
- Producto inactivo: no aparece en el catálogo.
- Pantalla estrecha (360 px): encabezado, navegación y acceso al carrito siguen operables.
- Producto con varios colores: el modelo los soporta; la selección de color en detalle es de HU-05 (fuera de esta spec).

## Fuera de alcance
- Autenticación y panel de administración (HU-07+), CRUD de productos/marcas en UI (HU-08–HU-11, HU-31).
- Detalle de producto con selector de color (HU-05), búsqueda/filtros (HU-06).
- Carrito funcional, checkout, pedido, WhatsApp, correos y gestión de pedidos (HU-13+).
- Lógica de descuento/reposición de stock en transacciones de compra (sprints posteriores; HU-02 solo define estructura/datos).
- Contenido definitivo de “Quiénes somos”, textos legales finales y datos reales de contacto/horario (se usan datos de prueba en este sprint).

## Criterios de finalización
- Cumple criterios de aceptación de HU-01–HU-04 (Documento de Proyecto v0.5, §9).
- La app corre localmente con un comando documentado; CI ejecuta lint y compilación en cada push y en cada pull request hacia la rama principal.
- Migraciones aplican desde cero y existe carga de datos de ejemplo en base de datos.
- Catálogo muestra solo activos (imagen, nombre, precio COP) desde base de datos, con “Ver más” y mensaje de vacío; layout usable desde 360 px.
- Verificado en entorno de pruebas y documentación afectada actualizada (DoD).

## Dudas abiertas
- Ninguna.
