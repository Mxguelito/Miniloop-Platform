# MiniLoop Guardian — etapas 08 a 12

Estado: preparación técnica y ensayos automatizados; no autorización de producción comercial.

## 08 · Recuperación

Se amplía el ensayo existente de pg_dump/pg_restore con un evento ficticio de auditoría. Después de restaurar, se comprueba que UPDATE, DELETE y TRUNCATE siguen rechazados por el trigger y que las huellas y secuencias coinciden. La base original no se sobrescribe; el ensayo solo permite un PostgreSQL local miniloop_test y crea bases descartables. Ver [RESPALDO_RESTAURACION.md](RESPALDO_RESTAURACION.md). Los respaldos externos, cifrado, frescura, recuperación de archivos y secretos, responsables y RPO/RTO siguen pendientes de comprobación en el entorno autorizado.

## 09 · Seguridad y sesiones

- JWT: identificador positivo, decimal ASCII canónico y dentro del dominio de la columna de usuario; versión de sesión no negativa y dentro del dominio BIGINT. Los tokens propios existentes siguen usando el formato canónico.
- Pruebas con tokens firmados reales y usuarios ficticios: acceso anónimo y cuenta normal rechazados en resumen, auditoría, directorio y ambos monitores; exportación rechazada a cuenta normal y a sesión revocada. La sesión previamente válida pierde acceso al incrementar la versión. Para estos ensayos se deshabilita MFA únicamente en la configuración del test; el circuito MFA mantiene sus propias pruebas.
- Pendiente revisión de dependencias con una fuente de avisos actualizada (por ejemplo, pip-audit y npm audit), configuración de MFA, privilegios mínimos, secretos, TLS, CORS, limitación de solicitudes, revisión de endpoints restantes y evaluación independiente. No se afirma ausencia de vulnerabilidades.

## 10 · Capacidad

Prueba reproducible en PostgreSQL migrado, local y descartable con 100.000 consorcios ficticios: verifica totales, filtro de estado, primera página con límite de 25 y 32 búsquedas exactas mediante 8 hilos y sesiones independientes. Los límites de ejecución SQL son guardas de la prueba, no promesas de latencia. Se conserva la prueba de un millón de eventos de Sentinel y el benchmark separado de un millón de consorcios en SQLite. No se simula un millón de usuarios, ni tráfico HTTP concurrente distribuido, ni pagos. Pendiente medir p95/p99, tasas de error, capacidad de conexiones, escrituras y consumo de recursos con volumen representativo en un entorno aislado.

## 11 · Trazabilidad y privacidad

Alta y anulación de ventas presenciales se registran en la misma transacción de stock/venta. Se conserva la idempotencia: una repetición de la misma operación no registra un segundo evento; una anulación rechazada tampoco. La auditoría almacena acción, actor y número de venta, no monto, medio de pago, motivo ni productos. Color de comercio y filtro por tipo de venta; no se incluyen en el historial de consorcio. Las ventas anteriores no se reconstruyen. Pendiente instrumentar los flujos restantes de Sentinel (fotos, automatismos, integraciones y lecturas adicionales) y revisar el alcance/retención con responsables autorizados. No es certificación, firma digital ni asesoramiento jurídico.

## 12 · Puerta de lanzamiento

| Control | Evidencia técnica / pendiente |
| --- | --- |
| CI, pruebas de transacciones, migraciones, aislamiento y privacidad | Suites del repositorio, asociar SHA y ejecución aprobada. |
| Rendimiento interno | Guardian 07; no equivale a disponibilidad externa. |
| Recuperación | Ensayo sintético; faltan copias externas verificadas y recuperación representativa. |
| Operación real | Confirmar configuración, observabilidad externa, alertas, soporte y responsables. |
| Seguridad | MFA y permisos verificados en entorno autorizado; revisar dependencias y privilegios. |
| Capacidad | Pruebas sintéticas parciales; falta carga HTTP realista controlada. |
| Contratos, privacidad, datos fiscales, facturación y medios de pago | Validación profesional y operativa; no inferir obligaciones ni dar por aprobado el contrato. |
| Primer cliente | Aprobación explícita del fundador, evidencia de las puertas anteriores y aceptación del circuito integral en entorno autorizado. |

Si falta evidencia, el lanzamiento comercial permanece pendiente. No configurar cobros reales, no ejecutar carga ni restauraciones sobre producción y no activar servicios pagos desde este hito. Mantener [LAUNCH_CHECKLIST.md](LAUNCH_CHECKLIST.md), [LEGAL_COMPLIANCE.md](LEGAL_COMPLIANCE.md) y [SENTINEL_03B_06.md](SENTINEL_03B_06.md) como referencias. Registrar fecha, commit, responsable, entorno y resultado de cada verificación sin incluir datos personales ni credenciales.
