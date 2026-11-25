# Spec 016 — HU-29: Publicación de páginas legales

Estado: aprobada; mergeada en `main` vía PR #49; pendiente de revisión legal final antes de cierre comercial/legal.

## Contexto y objetivo

El proyecto tiene una página `/legales` provisional y el checkout ya enlaza desde el consentimiento de tratamiento de datos. La planeación pide publicar términos y condiciones, política de privacidad, política de devoluciones y garantía, con coherencia con la Ley 1581/2012 y la Ley 1480/2011.

HU-29 debe reemplazar el texto provisional por contenido publicable, mantener los enlaces existentes y dejar claro qué partes requieren aprobación legal antes de considerar la historia terminada.

## Usuarios

- Cliente: necesita consultar garantía, términos, tratamiento de datos y devoluciones antes de comprar.
- Dueño del negocio: necesita publicar las políticas de la tienda.
- Administrador del sitio: necesita un único lugar mantenible para el contenido legal.

## Historias de usuario

- HU-29. Como dueño del negocio, quiero publicar términos y condiciones, política de privacidad y política de devoluciones para informar al cliente y cumplir la normativa colombiana aplicable.
- RF-15. El sistema muestra páginas con la garantía, los términos y el tratamiento de datos personales.

## Definiciones

- **Texto publicable:** redacción aprobada por el negocio y, cuando aplique, revisada por asesor legal.
- **Garantía:** según decisión del cliente, cambio por la misma referencia o ajuste de diferencia; no devolución total del dinero.
- **Tratamiento de datos:** información sobre datos recogidos en checkout, finalidad, conservación, derechos del titular y canal de contacto.

## Requisitos funcionales

- **RF-01:** EL SISTEMA muestra en `/legales` cuatro secciones identificables: garantía, términos y condiciones, tratamiento de datos personales y política de devoluciones.
- **RF-02:** SI el cliente consulta la sección de garantía, ENTONCES EL SISTEMA explica el cambio por la misma referencia o el ajuste de diferencia y aclara que no hay devolución total del dinero, usando el texto aprobado por el negocio.
- **RF-03:** SI el cliente consulta los términos y condiciones, ENTONCES EL SISTEMA informa el ámbito de la tienda, precios en COP, disponibilidad por color, formas de entrega y costos vigentes, verificación manual del pago y ausencia de cobro o almacenamiento de datos de tarjetas.
- **RF-04:** SI el cliente consulta el tratamiento de datos personales, ENTONCES EL SISTEMA informa los datos recogidos en checkout, la finalidad de uso, la base legal, la conservación, los derechos del titular y el canal de contacto, con referencia a la Ley 1581/2012.
- **RF-05:** SI el cliente consulta la política de devoluciones, ENTONCES EL SISTEMA muestra el texto aprobado y compatible con la Ley 1480/2011 y con la regla de garantía definida por el negocio.
- **RF-06:** CUANDO el cliente abre el enlace de consentimiento desde `/checkout`, ENTONCES EL SISTEMA abre `/legales` directamente en la sección de tratamiento de datos personales.
- **RF-07:** EL SISTEMA mantiene el enlace “Garantía y legales” en navegación y pie de página apuntando a `/legales`.
- **RF-08:** CUANDO el contenido legal cambia, ENTONCES EL SISTEMA permite actualizarlo sin tocar componentes de checkout ni reglas de negocio.
- **RF-09:** EL SISTEMA muestra el contenido legible en móvil desde 360 px y en escritorio.

## Requisitos no funcionales

- **RNF-01:** La UI y los documentos usan español de Colombia y terminología coherente con la planeación.
- **RNF-02:** No se agregan dependencias, servicios ni CMS; el contenido vive en el repositorio.
- **RNF-03:** No se incluyen datos personales reales, secretos ni afirmaciones de cumplimiento legal no revisadas.
- **RNF-04:** Se reutilizan estilos y estructura de páginas existentes.
- **RNF-05:** El texto definitivo queda identificado como revisado o, si no hay revisión, la HU permanece bloqueada.

## Casos límite

- Falta el texto definitivo de alguna sección: no se publica como definitivo y la HU no se cierra.
- El asesor legal observa la política de devoluciones: se actualiza la spec y el contenido antes de fusionar.
- El enlace del checkout abre la página en una pestaña nueva: debe llegar a la sección correcta sin perder el carrito.
- Un cliente navega sin JavaScript: la página debe mostrar el contenido completo.
- El contenido es largo: la navegación por secciones debe ser legible y no romper el layout móvil.

## Fuera de alcance

- Publicar “Quiénes somos” (HU-30).
- Enviar correos al cliente (HU-24).
- Brindar asesoría jurídica o sustituir la revisión de un abogado.
- Cambiar reglas de pago, entrega, stock o pedidos.
- Agregar CMS, traducciones o nuevas rutas distintas de `/legales`.

## Criterios de finalización

- Spec 016 aprobada con la decisión sobre textos definitivos y revisión legal resuelta antes del plan.
- Plan y tareas 016 creados y aprobados.
- `/legales` reemplaza el texto provisional por las cuatro secciones requeridas.
- El enlace de consentimiento del checkout apunta a la sección de tratamiento de datos personales.
- Navegación y pie de página conservan el enlace a `/legales`.
- Verificación visual en móvil desde 360 px y escritorio.
- `npm.cmd run lint`, `npm.cmd run build` y `npm.cmd test` en verde.
- README, AGENTS, MEMORY y documentación afectada actualizados.
- PR revisado y mergeado a `main`.

## Decisiones aprobadas

- Publicar todo en una sola página `/legales` con secciones y anclas.
- Conservar literalmente la regla entregada por el negocio: “Garantía por funcionamiento: cambio por la misma referencia; si elige otro, se ajusta la diferencia; nunca se devuelve el valor completo.”
- Redactar términos y condiciones y tratamiento de datos personales en el proyecto, con referencia a Ley 1480/2011 y Ley 1581/2012.
- Mantener el enlace de consentimiento del checkout apuntando a la sección de datos personales.

## Decisiones pendientes

- Confirmación de revisión legal final de los textos, especialmente política de devoluciones frente a la Ley 1480/2011 y tratamiento de datos frente a la Ley 1581/2012. El merge de código no sustituye esa revisión y debe quedar registrado como pendiente.
