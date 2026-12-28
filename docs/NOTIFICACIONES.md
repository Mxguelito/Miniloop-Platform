# Centro de actividad — historial persistente (C18)

- **En curso:** tareas operativas y seguimientos vigentes. Marcar como visto no resuelve una tarea.
- **Historial:** movimientos registrados desde la migración a71d92e4c308, incluso si nadie tenía la aplicación abierta. Se pagina por ID y se puede marcar como leído.
- Las lecturas se guardan por cuenta; los recibos existentes del dispositivo se sincronizan al consultar.
- Eventos transaccionales: pedidos, cambios de entrega, ventas presenciales, comunicados, solicitudes, expensas y recargos. Un rollback no genera un evento visible. No se inventa un historial anterior a la migración.
- El historial no contiene datos de entrega, códigos, importes, textos libres ni nombres de vecinos; al consultar se vuelven a comprobar los roles, unidades y suscripciones vigentes.
- Las oportunidades de reparto y vencimientos por el paso del tiempo siguen siendo vistas operativas (no generan eventos históricos por reloj). No hay notificaciones automáticas de cada cambio de inventario.
- Sonido y alertas en pantalla con la app abierta conservan la preferencia local existente. No equivale a Web Push: cuando la app está cerrada no se muestra aviso del sistema operativo.
- La entrega con la app cerrada requiere el piloto C19 descrito más abajo.
- Antes de operación comercial, acordar política de retención y limpieza de eventos/recibos; actualmente no se eliminan automáticamente. No utilizar como auditoría contable.

## C19 — Afinado visual y piloto Web Push

- Los controles de navegación usan el color y relieve del módulo. Los accesos cruzados a Mis pedidos y Comercios usan el naranja y azul de destino; los estados de error y las acciones destructivas conservan su semántica.
- Un pedido nuevo recibido por un comercio dispara un efecto original de venta de 3,5 segundos, no cada actualización del pedido. Hay pruebas de sonido normales y de venta en Actividad. El volumen y decaimiento se ajustaron para no saturar; el sonido requiere consentimiento y puede depender del navegador.
- Web Push está desactivado por defecto. La nueva migración b82e03f5d419 prepara una tabla de suscripciones y una cola transaccional. No reenvía eventos previos. Hasta cinco dispositivos por cuenta; la autorización vence a los 30 días y puede renovarse mediante activación.
- El worker comprueba identidad, vigencia, permisos y lectura antes de enviar. El envío exitoso elimina el trabajo, las respuestas 404/410 revocan la suscripción, los errores transitorios reintentan hasta cinco veces y no se envían eventos de más de 24 h. Entrega de mejor esfuerzo, no exactamente una vez. Requiere una instancia de worker en el piloto.
- En pantalla bloqueada se utiliza un texto genérico sin datos del negocio ni del vecino. El sonido del sistema operativo no se personaliza mediante Web Push; el efecto de venta se reproduce dentro de MiniLoop abierto.
- Para un piloto **autorizado**, instalar `python -m pip install -r requirements-push.txt` además de las dependencias del backend, aplicar la migración en la base de prueba y generar un par VAPID P-256 con una herramienta del paquete py-vapid. Conservar la clave privada fuera de Git. Configurar `MINILOOP_PUSH_ENABLED=1`, `MINILOOP_VAPID_PUBLIC_KEY` (base64url sin padding de 65 bytes no comprimidos); en el worker añadir `MINILOOP_VAPID_PRIVATE_KEY` (base64url) y `MINILOOP_VAPID_SUBJECT` (mailto: de contacto). Ejecutar `python -m scripts.enviar_notificaciones_push --once` para una tanda o sin --once para el proceso continuo. No habilitar en producción sin comprobar la entrega real, revocación y costos de alojamiento. En iOS/iPadOS, probar desde la app añadida a pantalla de inicio, con permiso explícito (WebKit 16.4+).
- Antes de habilitar comercialmente, revisar limpieza de suscripciones vencidas, retención y observabilidad de entregas sin exponer claves.

## C20 — Inicio y bandeja de actividad

- Inicio reutiliza el logotipo 3D oficial de la landing, mantiene las cuatro
  tarjetas y alinea la cuadrícula sin desplazamientos por hover táctil.
- Actividad abre un diálogo modal nativo, con cierre por Escape, botón y
  pulsación fuera del diálogo; foco contenido en el diálogo y retorno al acceso.
  Una sola región desplazable para los avisos, con cabecera y navegación fijas.
- Se distinguen acciones pendientes y movimientos históricos sin leer. Al abrir
  se priorizan las acciones, y si solo hay novedades históricas se abre Historial.
  Ambos listados admiten el filtro por módulo; si se filtra un historial paginado,
  solo se muestran coincidencias de las páginas cargadas.
- Preferencias separadas para sonido, pruebas de audio y Web Push. Se conservan
  los permisos, la lectura persistente y las rutas a las operaciones originales.
- Sin migración ni cambios en entrega de mensajes. Falta validación de interacción
  en iPhone/Android, prueba con varias cuentas y habilitación autorizada de Web Push.

## C30 — Bandeja de actividad intuitiva

- Tres vistas excluyentes en interfaz: **Por atender** (acciones pendientes incluso
  si se vieron), **Avisos** (seguimientos y otros avisos operativos) e **Historial**
  persistente. Se priorizan acciones y luego movimientos sin leer al abrir.
- Selector de categorías sin desplazamiento horizontal; filtro de no leídos en
  Historial, agrupación por fecha local de Argentina y acción de lectura explícita.
  Los filtros históricos siguen limitados a páginas cargadas y no son búsquedas
  exhaustivas; la actualización periódica vuelve a consultar la página más reciente.
- Estados reconocidos se traducen a etiquetas legibles sin cambiar los estados de
  negocio ni asignar tareas por texto; estados desconocidos conservan el texto.
  Cada módulo conserva su color, ícono y destino original.
- Sin cambios en backend, controles de acceso, pagos, sonidos o envío Web Push.
  Verificación física en iPhone/Android pendiente.
