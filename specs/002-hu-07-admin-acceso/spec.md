# Spec 002 — HU-07: Inicio de sesión del administrador

Estado: implementada (ajustada por acuerdo: mensajes específicos para bloqueo/expiración y credenciales incorrectas genéricas)

## Contexto y objetivo
Habilitar el acceso seguro del administrador al panel de gestión de la tienda, como prerrequisito para administrar productos y pedidos en sprints posteriores. Cubre HU-07 del Sprint 2 (backlog v0.5).

## Usuarios
- Administrador del negocio: accede al panel para gestionar la tienda.
- Visitante/cliente: no tiene acceso al área de administración.

## Historias de usuario
- HU-07. Como administrador, quiero iniciar sesión de forma segura para acceder al panel de gestión.

## Definiciones
- **Sesión de administrador válida:** sesión autenticada que no ha expirado por inactividad (10 minutos) y que identifica al administrador.
- **Bloqueo temporal:** periodo de 30 minutos durante el cual el sistema impide nuevos intentos de inicio de sesión tras alcanzar el límite de intentos fallidos.

## Requisitos funcionales
- RF-01 (HU-07): EL SISTEMA permite al administrador iniciar sesión proporcionando correo y contraseña.
- RF-02 (HU-07): EL SISTEMA almacena la contraseña del administrador de forma cifrada y nunca en texto plano.
- RF-03 (HU-07): SI las credenciales de inicio de sesión son incorrectas (correo inexistente o contraseña errónea), ENTONCES EL SISTEMA muestra un mensaje genérico que no indica cuál dato falló.
- RF-04 (HU-07): MIENTRAS no exista una sesión de administrador válida, EL SISTEMA impide el acceso a todas las rutas y acciones de administración verificándolo en el servidor y redirige al inicio de sesión.
- RF-05 (HU-07): CUANDO el administrador inicia sesión correctamente, EL SISTEMA establece una sesión mediante una cookie con atributos de seguridad.
- RF-06 (HU-07): CUANDO el administrador selecciona «Salir» o la sesión expira tras 10 minutos de inactividad, EL SISTEMA cierra la sesión, exige una nueva autenticación y muestra un mensaje indicando que la sesión expiró por inactividad.
- RF-07 (HU-07): SI se registran 5 intentos fallidos de inicio de sesión, ENTONCES EL SISTEMA aplica un bloqueo temporal de 30 minutos que impide nuevos intentos durante ese periodo y muestra un mensaje específico indicando que la cuenta está bloqueada temporalmente.
- RF-08 (HU-07): EL SISTEMA no ofrece registro público de administradores.
- RF-09 (HU-07): EL SISTEMA dispone de un mecanismo para crear el administrador inicial tomando sus datos de variables de entorno, sin versionar credenciales.

## Requisitos no funcionales
- RNF-01: Los secretos y credenciales se gestionan fuera del repositorio (no versionados).
- RNF-02: La verificación de acceso a administración se realiza en el servidor (no únicamente ocultando elementos de la interfaz).

## Casos límite
- Acceso directo a una ruta o acción de administración sin sesión: redirige al inicio de sesión y no ejecuta la acción.
- Sesión expirada por inactividad (10 minutos) durante el uso del panel: redirige al inicio de sesión, exige nueva autenticación y muestra mensaje de sesión expirada.
- 5 intentos fallidos consecutivos: se activa un bloqueo temporal de 30 minutos y se muestra mensaje específico de cuenta bloqueada temporalmente.
- Credenciales incorrectas (correo inexistente o contraseña errónea): mismo mensaje genérico sin indicar cuál dato falló.

## Fuera de alcance
- Registro público de usuarios o administradores.
- Recuperación de contraseña, múltiples roles/perfiles de administrador y gestión de cuentas de clientes.
- Gestión de productos, pedidos u otras funcionalidades del panel (cubiertas por HU-08, HU-09 y sprints posteriores).

## Criterios de finalización
- Cumple los criterios de aceptación de HU-07 del Sprint 2 (con ajuste acordado: mensajes específicos para bloqueo/expiración y credenciales incorrectas genéricas).
- Existe una prueba automática que verifica que el acceso sin sesión a la administración es rechazado.
- Lint, verificación de tipos, compilación y pruebas en verde; funciona en celular (360 px) y escritorio; sin secretos expuestos; validaciones en servidor.
- Documentación afectada actualizada y cambio verificado en entorno de pruebas (DoD).

## Dudas abiertas
- Ninguna.
