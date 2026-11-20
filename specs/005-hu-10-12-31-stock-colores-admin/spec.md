# Spec 005 - HU-10, HU-12 y HU-31: Gestión de colores, stock por variante y desactivación de productos

Estado: implementada y verificada (lint, build, test y verificación manual en entorno de pruebas en verde)

## Contexto y objetivo
Permitir al administrador gestionar las variantes por color y el stock de cada producto, y desactivar/reactivar productos sin romper el historial de pedidos, para que la tienda venda solo variantes disponibles con información real. Cubre HU-31, HU-12 y HU-10 del Sprint 3 (backlog v0.5), organizadas como tema "admin/stock por color".

**Dependencias:** Spec 002 (acceso/protección admin) y Spec 003 (gestión base de productos). La gestión de colores/stock en formularios fue diferida en Spec 003 a HU-10/HU-31.

## Usuarios
- Administrador autenticado: gestiona colores, stock y visibilidad (activo/inactivo) de productos desde el panel.

## Historias de usuario
- HU-31. Como administrador, quiero agregar colores a un producto, cada uno con su stock, para vender cada variante sin errores.
- HU-12. Como administrador, quiero controlar el stock de cada color para no vender productos agotados.
- HU-10. Como administrador, quiero eliminar un producto para que deje de mostrarse (se desactiva sin romper pedidos antiguos).

## Definiciones
- **Producto activo:** producto visible en catálogo/búsqueda de la tienda; los inactivos no se muestran.
- **Producto inactivo:** producto marcado como no visible; no se borra de la base de datos y conserva su historial.
- **Color/variante:** opción de color asociada a un producto, identificada por nombre dentro del producto, con su propio stock.
- **Stock por color:** cantidad disponible (entero ≥ 0) de una variante específica.
- **Stock total del producto:** suma del stock de todos sus colores.
- **Color agotado:** variante con stock igual a 0.
- **Producto agotado:** producto activo cuyos colores tienen todos stock igual a 0.
- **Operación atómica de stock:** descuento o reposición que se ejecuta de forma indivisible, sin dejar el stock en negativo, incluso ante operaciones concurrentes.

## Requisitos funcionales

### HU-31: Colores del producto con su stock
- RF-01 (HU-31): CUANDO el administrador crea o edita un producto, EL SISTEMA permite agregar, editar y quitar colores; cada color tiene nombre y stock.
- RF-02 (HU-31): SI un producto se guarda como activo, ENTONCES EL SISTEMA exige que tenga al menos un color.
- RF-03 (HU-31): EL SISTEMA completa los productos existentes del Sprint 2 que no tengan colores mediante un script de migración de datos idempotente, ejecutable en entornos existentes, que les asigna un color "Único" con stock 0, de forma que queden consistentes con la regla de producto activo.
- RF-04 (HU-31): SI el administrador intenta guardar un color cuyo nombre ya existe dentro del mismo producto, ENTONCES EL SISTEMA rechaza la operación con un mensaje claro y la base de datos impide la duplicidad.
- RF-05 (HU-31): SI un color ya aparece en un pedido, ENTONCES EL SISTEMA impide quitarlo, muestra un mensaje claro y solo permite dejar su stock en 0.
- RF-06 (HU-31): EL SISTEMA muestra en el selector de color del detalle del producto (HU-05) los colores reales del producto.
- RF-07 (HU-31): EL SISTEMA realiza en el servidor las validaciones de colores y stock. Existen pruebas automáticas del rechazo por nombre de color repetido dentro del producto y del intento de quitar un color asociado a pedidos.

### HU-12: Stock por color
- RF-08 (HU-12): EL SISTEMA muestra en la lista de productos del panel el stock total del producto y el stock de cada color.
- RF-09 (HU-12): CUANDO el administrador cambia el stock de un color, EL SISTEMA acepta únicamente valores enteros mayores o iguales a 0.
- RF-10 (HU-12): SI un color tiene stock 0, ENTONCES EL SISTEMA lo presenta como "Agotado" en la tienda. SI todos los colores de un producto activo tienen stock 0, ENTONCES EL SISTEMA presenta el producto como "Agotado" en el catálogo y en el detalle.
- RF-11 (HU-12): EL SISTEMA provee operaciones para descontar y reponer stock de un color (para uso del flujo de pedidos en Sprint 4) que se ejecutan de forma atómica, sin dejar nunca el stock en negativo, incluso ante dos operaciones simultáneas sobre el mismo color. Una prueba automática verifica que el stock nunca queda en negativo.
- RF-12 (HU-12): CUANDO el administrador modifica el stock, EL SISTEMA refleja los cambios en la tienda sin necesidad de esperar a un proceso diferido.

### HU-10: Eliminar (desactivar) producto
- RF-13 (HU-10): CUANDO el administrador pulsa el botón "Quitar de la tienda" de un producto en la lista, EL SISTEMA solicita confirmación mediante un diálogo con: título "¿Quitar [nombre del producto] de la tienda?", texto "Dejará de verse en el catálogo. Los pedidos anteriores no cambian. Puedes volver a activarlo cuando quieras.", botón "Cancelar" (foco por defecto) y botón de confirmación "Quitar de la tienda" (acción destructiva).
- RF-14 (HU-10): CUANDO el administrador confirma la desactivación, EL SISTEMA marca el producto como inactivo y no lo borra de la base de datos.
- RF-15 (HU-10): MIENTRAS un producto está inactivo, EL SISTEMA lo excluye del catálogo y de la búsqueda, y su página de detalle responde como "no encontrado".
- RF-16 (HU-10): EL SISTEMA conserva los datos de los pedidos anteriores asociados al producto; SI un pedido pendiente se cancela, ENTONCES EL SISTEMA repone el stock al color correspondiente aunque el producto esté inactivo.
- RF-17 (HU-10): MIENTRAS un producto está inactivo, EL SISTEMA lo muestra en el panel con estado "Inactivo" y ofrece la acción "Activar" en la lista sin solicitar confirmación adicional, además de permitir la reactivación mediante la casilla "Visible en la tienda" del formulario de edición.
- RF-18 (HU-10): EL SISTEMA exige sesión de administrador verificada en el servidor para desactivar o reactivar un producto.
- RF-19 (HU-10): Existe una prueba automática que verifica que un producto inactivo no aparece en el catálogo.

## Requisitos no funcionales
- RNF-01: Las validaciones de datos (colores, stock, estado) se ejecutan en el servidor; ningún dato nuevo se acepta sin validación.
- RNF-02: Las interfaces de administración y los efectos visibles en tienda son utilizables desde 360 px y en escritorio.
- RNF-03: Toda operación que modifique stock garantiza atomicidad y consistencia (sin valores negativos) ante concurrencia.

## Reglas y notas de integración
- El carrito vive en el navegador del cliente (no en el servidor). La disponibilidad final se confirma al revalidar al mostrar el carrito, en el checkout y, de forma definitiva, al crear el pedido en el servidor; si el producto fue desactivado o el stock cambió, esas validaciones posteriores resuelven el caso.
- Los pedidos ya creados no se modifican por cambios de visibilidad del producto; la reposición de stock por cancelación no depende de que el producto esté activo.

## Casos límite
- Producto activo sin colores: el sistema impide guardarlo y solicita al menos un color.
- Intento de quitar un color presente en algún pedido: se impide la eliminación y se informa que solo puede ponerse stock en 0.
- Nombres de color repetidos dentro del mismo producto: rechazo en servidor y restricción en base de datos.
- Todos los colores con stock 0: color(es) "Agotado" en tienda y producto "Agotado" en catálogo/detalle.
- Descuento concurrente sobre el mismo color con stock limitado: el stock nunca queda en negativo.
- Producto inactivo: no visible en catálogo/búsqueda, detalle "no encontrado", visible en panel como "Inactivo" y reactivable.

## Fuera de alcance
- Carrito de compras, checkout y creación/descuento de stock por pedidos (HU-13, HU-14, HU-15, HU-16 y siguientes; Sprint 3/4), salvo proveer las operaciones atómicas de stock requeridas para uso posterior.
- Gestión de marcas (HU-11), búsqueda/filtros (HU-06) y envío por WhatsApp (HU-18).
- Reservas de stock por carrito.

## Criterios de finalización
- Cumple los criterios de aceptación de HU-31, HU-12 y HU-10.
- Existen pruebas automáticas de: nombre de color repetido en producto, intento de quitar color con pedidos, operación de stock que nunca queda en negativo (incluido escenario concurrente), y producto inactivo no visible en catálogo.
- Lint, verificación de tipos, compilación y pruebas en verde; funciona en celular (360 px) y escritorio; sin secretos; validaciones en servidor.
- Desplegado y verificado en entorno de pruebas; documentación afectada (README, documento de proyecto) actualizada (DoD).

## Dudas abiertas
- Ninguna. (Etiqueta HU-10: "Quitar de la tienda"; productos Sprint 2 sin colores: script de migración de datos idempotente que asigna color "Único" con stock 0, ejecutable en entornos existentes.)
