# Guardian 07 — rendimiento interno de API

## Alcance implementado

- Super Admin → Legal y seguridad → Auditoría → Rendimiento de la API.
- Contadores por minuto: solicitudes HTTP, respuestas 5xx y promedio de duración.
- Resumen de respuestas de 1 segundo o más; umbral descriptivo, no SLA.
- Gráficos lineales seleccionables, tabla y hora de Argentina; ausencia de observación y ausencia de muestras de latencia se distinguen de cero.
- Ventana de 60 minutos de calendario incluyendo el minuto actual (puede estar incompleto); primer minuto del proceso también puede ser parcial.
- Middleware ASGI: mide hasta enviar el último cuerpo HTTP; excepción antes de comenzar la respuesta cuenta como 500. No incluye tareas posteriores al envío, latencia de red del usuario, respuestas interrumpidas después de comenzar ni cancelaciones. No distingue rutas ni almacena cuerpos, parámetros, IP, identificadores o secretos. Excluye OPTIONS, /health, /ready y la consulta del monitor.
- Una estructura acotada de 60 agregados en memoria con bloqueo breve; sin dependencia nueva ni escrituras de métricas en PostgreSQL. Consulta privada protegida por el permiso existente de Super Admin. No modifica la auditoría ni introduce migraciones.

## Lo que no mide

El alcance es el proceso de API que responde. Los datos se reinician con el proceso, no se agregan entre workers/instancias ni se preservan si falla la API. El reloj de las series se ancla al arranque y avanza con tiempo monotónico. No es disponibilidad histórica, p95/p99, medición distribuida, prueba de carga ni SLA. Si la API o la autenticación están caídas el panel puede no abrir; no sustituye una comprobación externa independiente.

## Operación pendiente antes del lanzamiento

Las rutas existentes /health (vida del proceso) y /ready (conexión y revisión de esquema) permiten configurar sondas externas. En un entorno autorizado comprobar que /ready falla si no hay conexión o el esquema no es correcto, y que la alerta externa llega a soporte. Medir disponibilidad, p95/p99, latencia de base y saturación; definir responsables, umbrales/SLO y retención con suficiente historial. No habilitar servicios pagos ni realizar pruebas contra producción sin autorización. Mantener abierta la tarea «Configurar monitoreo» del checklist hasta contar con evidencia externa de operación.
