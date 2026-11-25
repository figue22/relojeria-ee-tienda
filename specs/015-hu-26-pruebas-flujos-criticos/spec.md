# Spec 015 — HU-26: Pruebas automáticas de flujos críticos

Estado: aprobada

## Contexto y objetivo

El proyecto ya cuenta con pruebas automáticas para lógica pura e integración, pero la integración continua solo verifica lint y compilación. Además, no existe un plan de pruebas único que documente qué flujos críticos están cubiertos, qué se ejecuta con base de datos y qué se omite en entornos sin ella.

HU-26 debe cerrar esa brecha: garantizar que los flujos críticos de carrito, creación de pedidos y stock por color tengan pruebas automáticas, ejecutarlas antes de fusionar cambios en `main` y dejar documentado el inventario de cobertura.

## Usuarios

- Equipo de desarrollo: necesita detectar regresiones en lógica crítica antes de fusionar.
- Revisor de PR: necesita evidencia de que las pruebas críticas pasaron.
- Negocio: necesita que los flujos de compra, inventario y pedidos no se rompan entre entregas.

## Historias de usuario

- HU-26. Como equipo de desarrollo, quiero pruebas automáticas de los flujos críticos y su ejecución en integración continua para detectar regresiones antes de publicar.

## Definiciones

- **Flujo crítico:** camino de negocio cuya falla puede afectar ventas, inventario, cobro o trazabilidad del pedido.
- **Prueba de integración:** prueba que ejercita lógica real contra una base de datos aislada.
- **Prueba omitida:** prueba que no se ejecuta por ausencia de configuración fuera del entorno de integración continua y que debe reportarse explícitamente como omitida.

## Requisitos funcionales

- **RF-01 (HU-26):** EL SISTEMA mantiene pruebas automáticas del flujo de carrito que cubren agregar, incrementar, actualizar y quitar ítems; respetar stock disponible por color; y serializar/restorear un carrito persistente válido, vencido o dañado.
- **RF-02 (HU-26):** EL SISTEMA mantiene pruebas automáticas del flujo de pedido que cubren creación desde datos vigentes en base de datos, recálculo de precios y total, precio unitario histórico por ítem, validación de consentimiento y datos de entrega, atomicidad ante stock insuficiente y creación de un solo pedido en competencia por la última unidad.
- **RF-03 (HU-26):** EL SISTEMA mantiene pruebas automáticas del flujo de stock por color que cubren decremento e incremento, rechazo de stock negativo, reposición al cancelar un pedido aunque el producto esté inactivo y ausencia de sobreventa bajo operaciones concurrentes.
- **RF-04 (HU-26):** EL SISTEMA ejecuta la suite automática completa en cada push y en cada pull request dirigido a `main`, antes de permitir la fusión.
- **RF-05 (HU-26):** SI cualquier prueba de la suite falla, ENTONCES la verificación de integración continua falla y el cambio no queda listo para fusionar.
- **RF-06 (HU-26):** CUANDO una prueba requiere base de datos en integración continua, EL SISTEMA la ejecuta contra una instancia aislada, aplica la estructura vigente desde cero y elimina los datos creados al terminar.
- **RF-07 (HU-26):** CUANDO se ejecuta la suite fuera de integración continua sin configuración de base de datos, EL SISTEMA omite explícitamente las pruebas que la requieren y continúa con las pruebas puras.
- **RF-08 (HU-26):** EL SISTEMA documenta un plan de pruebas con inventario de flujos críticos, comandos de ejecución, dependencia o no de base de datos, criterio de omisión y registro de resultados.
- **RF-09 (HU-26):** EL SISTEMA ejecuta en integración continua los mismos comandos de lint, compilación y pruebas que se documentan para ejecución local.
- **RF-10 (HU-26):** SI una prueba revela una falla de regla de negocio, ENTONCES la corrección se trata como cambio de alcance y requiere spec, plan y tareas antes de implementarse.

## Requisitos no funcionales

- **RNF-01:** No se agregan dependencias nuevas para el marco de pruebas ni para la integración continua.
- **RNF-02:** Las pruebas usan datos ficticios y no registran secretos, tokens ni información personal real.
- **RNF-03:** Cada prueba con base de datos limpia sus propios registros y no depende del orden de ejecución.
- **RNF-04:** Las pruebas con “hoy” como parámetro reciben fechas explícitas y no dependen de la hora del sistema.
- **RNF-05:** La documentación de pruebas queda alineada con los comandos reales del proyecto y con la constitución vigente.

## Casos límite

- No hay configuración de base de datos en local: las pruebas puras pasan y las de integración se omiten con mensaje claro.
- Hay base de datos configurada pero la estructura no está aplicada: la integración continua falla con mensaje de error de preparación.
- Dos pedidos compiten por la última unidad de un color: solo uno se crea y el stock no queda negativo.
- Un pedido se cancela después de desactivar el producto: el stock del color se repone igualmente.
- Un carrito persistente tiene versión incompatible, está vencido o contiene datos dañados: se descarta sin lanzar errores.
- Una prueba falla de forma intermitente: se considera bloqueo y requiere corrección antes de cerrar la HU.

## Fuera de alcance

- Incorporar frameworks nuevos de pruebas o pruebas end-to-end de navegador.
- Cambiar reglas de negocio, pantallas o mensajes al usuario.
- Cubrir el 100 % del código; se priorizan flujos críticos.
- Resolver HU-24, HU-28, HU-29 o HU-30.
- Configurar despliegue a producción.

## Criterios de finalización

- Spec 015 aprobada, con la decisión sobre base de datos en integración continua resuelta antes del plan.
- Plan y tareas 015 creados y aprobados.
- Inventario de flujos críticos y plan de pruebas documentados.
- Pruebas existentes auditadas y casos faltantes agregados sin dependencias nuevas.
- Integración continua ejecuta lint, compilación y pruebas, y falla cuando falla cualquier prueba.
- `npm.cmd run lint`, `npm.cmd run build` y `npm.cmd test` en verde con base de datos disponible.
- README, AGENTS, MEMORY y documentación afectada actualizados.
- PR revisado y mergeado a `main`.

## Decisiones aprobadas

- La integración continua levanta una instancia PostgreSQL temporal, aplica la estructura vigente desde cero y ejecuta la suite completa, incluidas las pruebas de integración.
- Fuera de integración continua, las pruebas puras se ejecutan sin base de datos y las de integración se omiten explícitamente cuando no hay configuración.
