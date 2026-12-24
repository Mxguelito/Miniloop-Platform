# Centro de actividad — historial persistente (C18)

- **En curso:** tareas operativas y seguimientos vigentes. Marcar como visto no resuelve una tarea.
- **Historial:** movimientos registrados desde la migración a71d92e4c308, incluso si nadie tenía la aplicación abierta. Se pagina por ID y se puede marcar como leído.
- Las lecturas se guardan por cuenta; los recibos existentes del dispositivo se sincronizan al consultar.
- Eventos transaccionales: pedidos, cambios de entrega, ventas presenciales, comunicados, solicitudes, expensas y recargos. Un rollback no genera un evento visible. No se inventa un historial anterior a la migración.
- El historial no contiene datos de entrega, códigos, importes, textos libres ni nombres de vecinos; al consultar se vuelven a comprobar los roles, unidades y suscripciones vigentes.
- Las oportunidades de reparto y vencimientos por el paso del tiempo siguen siendo vistas operativas (no generan eventos históricos por reloj). No hay notificaciones automáticas de cada cambio de inventario.
- Sonido y alertas en pantalla con la app abierta conservan la preferencia local existente. No equivale a Web Push: cuando la app está cerrada no se muestra aviso del sistema operativo.
- Próximo hito: Web Push opcional, suscripción por dispositivo y revocación al cerrar sesión, VAPID fuera del repositorio, cola transaccional con reintentos y vencimiento, contenido genérico en pantalla bloqueada. Validar permisos y entrega real por dispositivo en entorno piloto antes de habilitar en producción.
- Antes de operación comercial, acordar política de retención y limpieza de eventos/recibos; actualmente no se eliminan automáticamente. No utilizar como auditoría contable.
