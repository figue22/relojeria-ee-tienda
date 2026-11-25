# Spec 013 — HU-27: Revisión de seguridad antes de publicar

Estado: implementada y verificada funcionalmente (PR #45 mergeado; pendiente validación visual en navegador)

## Contexto y objetivo

Antes de publicar la tienda, el equipo necesita una revisión de seguridad que cubra accesos, validaciones, secretos y límites de subida. La HU entrega evidencia en docs/seguridad.md, verifica controles existentes e implementa un límite de 5 pedidos por hora por IP en la creación de pedidos. No agrega funcionalidades de negocio nuevas fuera de este control de abuso.

## Usuarios

- Equipo de desarrollo/operación: verifica controles antes de publicar.
- Administrador: opera con accesos y subidas validadas.
- Cliente legítimo: puede comprar normalmente dentro del límite.
- Cliente/actor abusivo: recibe rechazo claro al exceder el límite.

## Historias de usuario

- HU-27. Como equipo, quiero una revisión de seguridad (accesos, validaciones, secretos, límites de subida) antes de publicar.

## Definiciones

- **Checklist de seguridad**: documento docs/seguridad.md con controles revisados, evidencia (archivo/ruta/config), estado (cumple / pendiente / no aplica MVP) y hallazgos.
- **Límite de subida**: restricción de tipo y tamaño máximo de archivos aceptados.
- **Rate limit de pedidos**: máximo 5 intentos de creación de pedido por la misma IP en una ventana rodante de 60 minutos.
- **IP cliente**: IP de origen de la solicitud, obtenida de forma segura desde headers de proxy/plataforma; si no se puede determinar, el sistema aplica la política definida en plan.

## Requisitos funcionales

- **RF-01 (HU-27):** EL SISTEMA cuenta con un checklist de seguridad en docs/seguridad.md que cubre, como mínimo: accesos admin, validación de entradas, manejo de secretos, límites de subida, protección de datos personales/pagos, rate limit de pedidos, configuración/despliegue, dependencias conocidas y hallazgos pendientes.
- **RF-02 (HU-27):** EL SISTEMA exige verificación de sesión de administrador en servidor para rutas y acciones administrativas que leen o mutan datos sensibles del negocio; el checklist evidencia esta cobertura.
- **RF-03 (HU-27):** SI una solicitud intenta crear más de 5 pedidos por hora desde la misma IP, ENTONCES EL SISTEMA rechaza la creación del pedido con un mensaje claro, no crea el pedido, no descuenta stock y no envía correo de respaldo.
- **RF-04 (HU-27):** EL SISTEMA valida en servidor los datos de entrada de checkout antes de crear un pedido, rechazando datos inválidos o incompletos.
- **RF-05 (HU-27):** EL SISTEMA restringe la subida de imágenes de producto a formatos JPG, PNG o WebP y tamaño máximo de 5 MB, validado en servidor.
- **RF-06 (HU-27):** EL SISTEMA no expone secretos en código fuente ni en el repositorio; .env.example documenta variables requeridas sin valores reales; .env permanece ignorado.
- **RF-07 (HU-27):** EL SISTEMA evita registrar datos sensibles en logs (secretos, tokens, credenciales, datos de tarjeta, PII innecesaria); el checklist registra evidencia y cualquier hallazgo.
- **RF-08 (HU-27):** EL SISTEMA aplica el control de rate limit antes de ejecutar efectos persistentes de negocio de la creación de pedido (registro de pedido, descuento de stock, correo de respaldo).

## Requisitos no funcionales

- **RNF-01 (Seguridad/RF-02):** Los controles de acceso admin no dependen solo de UI/middleware; acciones/server handlers validan sesión en servidor.
- **RNF-02 (Privacidad/RF-03):** El rate limit no almacena la IP en texto plano en persistencia de negocio ni en logs; usa un identificador derivado no reversible (hash con sal secreta/configurada) suficiente para la ventana de control.
- **RNF-03 (Integridad/RF-03,08):** El rechazo por rate limit o validación ocurre antes de efectos persistentes de negocio. El conteo debe ser seguro ante reintentos/concurrencia razonable del MVP.
- **RNF-04 (Compatibilidad):** La implementación debe ser compatible con el stack actual (Next.js App Router, Prisma/PostgreSQL, Vercel) y no requerir servicios externos nuevos.
- **RNF-05 (Mantenibilidad/RF-01):** El checklist es claro, verificable y ubica evidencia concreta; no oculta pendientes.
- **RNF-06 (Pruebas/DoD):** Existen pruebas automatizadas para el rate limit (permite hasta 5/hora por IP, rechaza el 6º, no causa efectos secundarios) y se ejecutan lint, build y tests.

## Casos límite

- 5 pedidos en 60 minutos: permitidos; el 6º dentro de la ventana: rechazado.
- Ventana rodante: al cumplir 60 minutos desde el intento contado, vuelve a permitir.
- IP no disponible: política conservadora definida en plan; no debe bloquear injustificadamente el desarrollo local y debe documentarse.
- Misma IP, datos de checkout inválidos: no deben servir para evadir el límite; la regla exacta se define en plan y se prueba.
- Reintento/doble envío concurrente: no debe crear pedidos extra ni exceder el límite por carrera obvia.
- NAT compartido: clientes distintos pueden compartir IP; el mensaje de rechazo debe ser claro y neutral.

## Fuera de alcance

- WAF, CAPTCHA, anti-bot avanzado o servicio externo de rate limiting.
- Pasarela de pagos, almacenamiento de datos de tarjetas/cuentas bancarias.
- MFA, roles múltiples, auditoría avanzada.
- Headers de seguridad avanzados (CSP/HSTS) salvo hallazgo crítico directo; se pueden listar como pendiente.
- Cambios de textos legales (HU-29).

## Criterios de finalización

- [ ] RF-01 a RF-08 implementados/verificados.
- [ ] docs/seguridad.md creado con evidencia, estados y detalle del rate limit implementado.
- [ ] Rate limit 5 pedidos/hora por IP activo en creación de pedido, con prueba automatizada.
- [ ] No se introducen secretos, logs sensibles ni IP en texto plano persistida.
- [ ] 
pm.cmd run lint, 
pm.cmd run build y 
pm.cmd test pasan.
- [ ] Documentación afectada actualizada (README/MEMORY/spec/plan/tasks; AGENTS solo si surge regla permanente).

## Dudas abiertas

- Ninguna. Decisión aplicada: **HU-27 incluye implementación activa** de rate limit 5 pedidos/hora por IP en BD/Prisma, compatible con Vercel, con hash no reversible de IP y sin almacenar IP en texto plano.
