# Spec 012 - HU-11: Gestionar marcas

Estado: implementada (verificación manual OK; pendiente PR)

## Contexto y objetivo

El catálogo ya organiza productos por marca, pero el administrador no puede gestionarlas desde el panel. Esta historia agrega la gestión de marcas en administración para crear, renombrar y eliminar marcas con reglas claras, manteniendo la integridad del catálogo y los productos.

## Usuarios

- Administrador: gestiona las marcas del catálogo.
- Cliente: ve marcas actualizadas en catálogo, filtro y detalle de producto (impacto indirecto).

## Historias de usuario

- HU-11. Como administrador, quiero gestionar las marcas (categorías) para organizar el catálogo.

## Definiciones

- **Marca con productos asociados**: marca que tiene al menos un producto relacionado, sin importar si el producto está activo o inactivo.
- **Nombre normalizado para unicidad**: comparación del nombre sin considerar mayúsculas/minúsculas, tildes/diacríticos ni espacios sobrantes al inicio/final; los espacios internos múltiples se tratan como separadores equivalentes para validación.

## Requisitos funcionales

- **RF-01 (HU-11):** CUANDO un usuario sin sesión de administrador válida intenta acceder a la gestión de marcas o ejecutar una acción de marcas, EL SISTEMA rechaza la solicitud en el servidor y le impide realizar la acción.
- **RF-02 (HU-11):** CUANDO un administrador accede a la lista de marcas, EL SISTEMA muestra todas las marcas con la cantidad total de productos asociados a cada una (activos e inactivos).
- **RF-03 (HU-11):** CUANDO un administrador crea una marca con nombre válido, EL SISTEMA guarda la marca, recorta espacios sobrantes y la muestra en la lista.
- **RF-04 (HU-11):** CUANDO un administrador renombra una marca con nombre válido, EL SISTEMA actualiza el nombre, recorta espacios sobrantes y refleja el cambio en la lista.
- **RF-05 (HU-11):** SI un administrador intenta crear o renombrar una marca con nombre vacío, con longitud menor a 1 o mayor a 40 caracteres tras recortar espacios, o con un nombre que ya existe en otra marca sin distinguir mayúsculas ni tildes, ENTONCES EL SISTEMA rechaza la operación en el servidor, no persiste cambios y muestra un mensaje claro.
- **RF-06 (HU-11):** SI un administrador intenta eliminar una marca con productos asociados (activos o inactivos), ENTONCES EL SISTEMA impide la eliminación y muestra el mensaje: «Mueve sus productos a otra marca antes de eliminarla».
- **RF-07 (HU-11):** CUANDO un administrador confirma la eliminación de una marca sin productos asociados, EL SISTEMA elimina la marca y la retira de la lista.
- **RF-08 (HU-11):** CUANDO un administrador renombra una marca, EL SISTEMA refleja el nuevo nombre en el catálogo, el filtro público y los formularios de producto sin que el usuario tenga que recargar manualmente la página para ver el resultado de la acción.
- **RF-09 (HU-11):** EL SISTEMA muestra en el filtro público solo las marcas que tengan al menos un producto activo, en orden alfabético.

## Requisitos no funcionales

- **RNF-01 (Seguridad/RF-01):** La verificación de sesión de administrador se realiza en el servidor antes de listar, crear, renombrar o eliminar marcas.
- **RNF-02 (Integridad/RF-05,06):** Las validaciones de unicidad y la regla de no eliminación con productos asociados se aplican en el servidor, independientemente de la interfaz.
- **RNF-03 (Usabilidad/RF-07):** La eliminación de una marca sin productos requiere confirmación explícita del administrador antes de ejecutarse.
- **RNF-04 (Consistencia/RF-08):** Tras una acción exitosa de gestión de marcas, la interfaz administrativa muestra el estado actualizado sin recarga manual.
- **RNF-05 (Pruebas/DoD):** Existen pruebas automatizadas que cubren nombres repetidos con otra tilde o mayúscula, bloqueo al eliminar una marca con productos y acceso sin sesión.

## Casos límite

- Nombre con espacios al inicio/final: se recorta antes de validar y guardar.
- Nombre con solo espacios: se rechaza como vacío.
- Renombrar una marca con su mismo nombre (misma capitalización/tildes): se acepta sin crear duplicado; no debe fallar por colisión consigo misma.
- Renombrar con variación solo de mayúsculas/tildes de otra marca existente: se rechaza.
- Marca con productos inactivos y ningún activo: no se puede eliminar; el filtro público no la lista (ya cubierto por RF-09).
- Eliminación concurrente o marca ya eliminada: el sistema responde con error claro y no deja estado inconsistente.
- Lista sin marcas: la interfaz muestra un estado vacío claro.

## Fuera de alcance

- Desactivar/activar marcas (la historia solo contempla crear, renombrar y eliminar).
- Reasignación masiva de productos entre marcas desde la pantalla de marcas.
- Paginación, búsqueda o importación masiva de marcas.
- Cambios en la lógica de productos más allá de reflejar el nombre de marca actualizado.

## Criterios de finalización

- [ ] RF-01 a RF-09 implementados y verificados.
- [ ] RNF-01 a RNF-05 cumplidos.
- [ ] Pruebas automatizadas cubren: nombre duplicado con distinta tilde/mayúscula, bloqueo de eliminación con productos asociados, y acceso/acción sin sesión.
- [ ] `npm.cmd run lint`, `npm.cmd run build` y `npm.cmd test` pasan.
- [ ] Verificación manual en móvil (360 px) y escritorio registrada.
- [ ] Documentación afectada actualizada (README/MEMORY/spec/plan/tasks).

## Dudas abiertas

- [NECESITA ACLARACIÓN] Ninguna por ahora. La ruta técnica/UI exacta y el patrón visual se definirán en el plan siguiendo convenciones existentes del panel admin.
