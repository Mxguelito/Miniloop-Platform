# AURALOVI Sentinel — 03B a 06

## 03B: cobertura de operaciones comerciales

Eventos explícitos, con identificador de cuenta y registro, en la misma transacción que la operación. Incluye alta y cancelación de pedidos, transiciones atendidas por el comercio, alta de comercios, pausas, cambios de productos y jornadas de repartidores. Delivery registra asignación, llegada, retiro, viaje, entrega, devolución, bloqueos de código e incidencias reportadas, en los caminos instrumentados. No se guardan códigos, descripciones privadas, domicilios, imágenes ni valores de pago en estos eventos.

El listado de auditoría global usa las mismas categorías visuales que la plataforma. La auditoría local de consorcio mantiene su alcance propio.

Cobertura incremental, no completa: aún quedan por revisar ventas presenciales, fotografías de catálogo/perfil comercial, cambios automáticos sin actor, lecturas sensibles adicionales, integraciones y otros flujos. Las acciones de Delivery tienen el ID de entrega e incidencias el ID de incidencia; no constituyen por sí solas un historial unificado por pedido. Los eventos previos a la incorporación no se reconstruyen.

## 04: señales orientativas

El monitor conserva el gráfico lineal de 24 horas / 7 días y muestra horas que alcanzan umbrales iniciales: 20 HTTP 401 del login, 10 HTTP 429 combinados o 30 HTTP 403 de otras rutas por hora. Son valores provisionales de revisión operativa, no una definición de ataque ni una sanción automática. El 403 del login se excluye por posibles desafíos de autenticación legítimos. Se incluye la hora en curso; la última coincidencia y la cantidad de horas con señal se muestran. No hay notificaciones externas ni vigilancia en segundo plano.

## 05: integridad

Migración PostgreSQL: trigger de sentencia impide UPDATE, DELETE y TRUNCATE ordinarios sobre auditoria_admin. INSERT sigue permitido. El propietario de la base o un administrador privilegiado puede desactivar o eliminar el trigger: no equivale a almacenamiento WORM, firma digital, prueba de identidad ni garantía jurídica. Debe definirse una política de retención y mantenimiento autorizado antes del lanzamiento. La migración agrega índices; planificar el tiempo de bloqueo y capacidad de disco en bases grandes, previa copia verificada.

Super Admin puede exportar hasta 100 eventos seleccionados, sin nombres actuales ni datos de perfil, en JSON con contenido serializado y huella SHA-256 de sus bytes UTF-8. La exportación registra el actor y el ID del evento más reciente de la selección (no todos los IDs del lote); no se registra la lectura del archivo después de descargarlo. Comparar la huella permite detectar cambios si se conserva una copia confiable de la huella; un atacante que cambia contenido y huella no se detecta por este mecanismo. No es una firma digital ni reemplaza el resguardo independiente de evidencia.

## 06: escalabilidad de auditoría

Consultas paginadas por cursor ID, hasta 100 registros por respuesta, y filtro por tipo + ID del objeto. Índices compuestos para objeto/ID, acción/ID, actor/ID, consorcio/ID, rol observado/ID. No se descargan todos los eventos para buscar en el navegador. El exportador limita la selección a 100 registros, y la consulta de señales a 24 o 168 horas.

Prueba de integración en PostgreSQL crea un millón de eventos sintéticos en una base desechable separada, verifica cursor, búsqueda exacta, uso del índice por EXPLAIN y bloqueo de mutaciones. La prueba no representa un millón de consorcios reales, ni concurrencia de un millón de usuarios, ni la capacidad de Render. No prueba latencias de todos los filtros, disponibilidad, recuperación, capacidad de almacenamiento ni carga distribuida de la aplicación completa.

Antes de producción: medir p95/p99, concurrencia de escrituras, tamaño de tablas/índices, sostenibilidad del polling, restauración, separación de privilegios y política de retención; probar con un entorno de carga aislado. No habilitar cobros, clientes reales ni cambios operativos por este hito.
