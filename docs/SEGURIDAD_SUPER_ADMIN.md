# Super Admin — segundo factor (preparación, desactivado por defecto)

## Alcance

El segundo factor es TOTP de seis dígitos (SHA-1, 30 segundos, ventana actual y anterior). Se exige después de contraseña válida para todas las cuentas con rol SUPER_ADMIN solamente si SUPER_ADMIN_MFA_REQUIRED=true. El rol se consulta en la base en cada petición autenticada, incluyendo las rutas no administrativas. JWT sin prueba del factor o emitidos con otra clave TOTP se rechazan cuando la política está activa. Cuentas normales no requieren TOTP.

Los secretos individuales (20 bytes aleatorios codificados en 32 caracteres Base32) se preparan fuera del repositorio, por ID de usuario, y se cargan a través del mecanismo de secretos del host en SUPER_ADMIN_MFA_SECRETS (objeto JSON con claves de ID y valores Base32). Nunca enviar secretos, códigos, capturas de enrolamiento ni credenciales por chat, correo, logs ni Git. El formato de secreto de entorno es una opción inicial de despliegue, no equivale a un KMS/HSM ni a cifrado de campo por la aplicación; verificar protección y acceso en el proveedor. No reutilizar semillas ni usar vectores de prueba.

## Antes de habilitar

1. Confirmar CI completo y migración b17c4a902e61 con backup y restauración ensayados en un entorno no productivo.
2. Inventariar los IDs de todos los Super Admin activos, verificar su legitimidad y retirar accesos innecesarios por el procedimiento autorizado. Provisionar una semilla única de alta entropía por cuenta bajo control del titular. Representar cada ID de usuario como clave decimal, no su correo.
3. En un entorno de prueba, con credenciales ficticias y una aplicación autenticadora independiente, probar el código, la rotación, caducidad, límite de intentos, sesión antigua, cuenta no provisionada y acceso de usuario no privilegiado. No probar con dinero ni datos reales.
4. Definir recuperación: guardar la semilla de respaldo en una bóveda segura, separada del dispositivo de autenticación. Si se pierde o compromete, el operador autorizado verifica identidad fuera de la aplicación, revoca accesos a la infraestructura comprometida, rota la semilla por una nueva, registra la intervención y verifica una sesión nueva. No crear bypass público ni desactivar MFA para recuperar acceso. Revisar rotación del JWT si también se comprometió su clave. No resetear contadores sin una revisión de seguridad. No hay recuperación autoservicio ni códigos de recuperación implementados.
5. Solo tras aprobación expresa, migrar, desplegar frontend y backend y activar la política en todas las instancias de forma coordinada, verificar que todos los Super Admin pueden iniciar sesión y que las sesiones antiguas se rechazan. Abrir una nueva sesión con la app autenticadora. La función queda desactivada hasta esta decisión; no es una medida de producción ya aplicada.

Cuando la configuración obliga MFA, errores de configuración global impiden iniciar el servicio; un Super Admin sin semilla válida no obtiene token. Se conservan contadores por cuenta en PostgreSQL bajo bloqueo de fila: un código consumido no puede repetirse; se permiten hasta 5 intentos con contraseña válida por ventana fija de 5 minutos (pueden coincidir ventanas consecutivas). El límite de intentos de contraseña, auditoría inmutable, MFA de otros roles y revocación general de sesión quedan pendientes. No usar SQLite en producción para esta garantía de concurrencia.

El servicio emite un evento de resultado de MFA por logger de aplicación (ID interno, éxito/fallo, sin secreto/código); la configuración, retención y acceso a logs del host deberán comprobarse. No es una auditoría transaccional ni un registro completo de acciones del Super Admin. TOTP no evita phishing ni robo del token ya emitido; HTTPS, protección contra XSS, sesiones seguras y una posible migración a passkeys siguen siendo relevantes.

Referencias: https://www.rfc-editor.org/rfc/rfc6238 y https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet

## Auditoría de operaciones privilegiadas

La ruta privada `/admin/auditoria` consulta eventos persistentes desde su habilitación.
Cubre creación de zonas, revisión y resolución de reclamos, y resolución o reapertura de
incidencias Delivery (incluida regeneración de códigos). La escritura integra la misma
transacción de negocio; si falla, se revierte la operación. Se registra identificador
del administrador, acción enumerada, tipo e identificador del objeto y fecha UTC.
No se copian códigos, secretos, ubicaciones, ni textos de reclamos.

No reconstruye actividad anterior, no registra lecturas ni intentos fallidos, y no
es una bitácora inmutable frente a un administrador de base de datos. La conservación,
acceso a respaldos y exportación a un almacén independiente deben definirse antes
de ampliar el personal autorizado. Los identificadores de usuario siguen siendo datos
personales; restringir su acceso y conservarlos sólo durante el plazo justificado.


## Sentinel Security: monitor agregado

El panel global de auditoría, exclusivo de Super Admin, consulta 24 o 168 horas
de señales HTTP 401, 403 y 429 de rutas reconocidas, separando POST /auth/login
de las demás rutas. Los 403 de login incluyen desafíos MFA normales; un 401/403
no implica necesariamente ataque. Se omiten OPTIONS y rutas no reconocidas.
Se almacenan únicamente hora UTC, categoría fija y contador (hasta seis filas por
hora, con incremento atómico). No hay IP, identidad, ruta solicitada, correo,
credencial ni contenido de petición. También se agregan accesos confirmados y
revocaciones de sesiones desde el historial existente. El intervalo incluye la
hora actual incompleta; no se reconstruyen datos previos a cada función.

Si falla la escritura de una señal, la respuesta original se conserva y se emite
una advertencia sin datos de la solicitud. El cero no demuestra ausencia de
incidentes. Aún falta validar carga real, retención, alertas, disponibilidad
del monitor y registros externos independientes; no es una auditoría forense
inmutable ni cubre todas las operaciones o errores HTTP. Antes de habilitar
en producción, probar migración, permisos, concurrencia y restauración con
PostgreSQL, y definir conservación y límites de tráfico.

## Sentinel 03: trazabilidad de identidad

Los nuevos eventos guardan el rol global y, cuando corresponde, el rol de
membresía del actor observado por consulta durante la misma transacción. No se
reconstruyen ni completan los registros anteriores con el rol actual; se
muestran como sin registro. Si no hay membresía o existen roles contradictorios,
el rol local queda sin registro. En la auditoría local no se expone el rol
global ni el nombre actual de una cuenta. El nombre que muestra el Super Admin
sigue siendo el de la cuenta actual, no una copia histórica.

El rol observado no demuestra por sí solo qué permiso concreto autorizó la
operación ni la identidad física de la persona. No se guarda el nombre
histórico, correo anterior/nuevo, fotos, credenciales ni payloads de peticiones.
Las modificaciones de nombre, correo y avatar se registran como tipos de
cambio en la misma transacción; una operación sin cambio no genera un evento.
Las acciones de negocio siguen registrando sus identificadores y resultados
confirmados, no los intentos individuales rechazados. Los índices actor/id, rol global histórico/id
y consorcio/id favorecen la paginación por cursor. La auditoría sigue siendo
parcial; faltan el inventario y cobertura de todas las operaciones de negocio,
estados anterior/posterior seleccionados, políticas de conservación,
observabilidad externa y garantías ante alteración de base de datos.
