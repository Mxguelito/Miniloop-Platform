# Launch Readiness — controles y evidencias
Fecha: 29/12/2026. **No autoriza operación comercial ni certifica cumplimiento legal.**

| Control | Evidencia técnica | Puerta pendiente |
|---|---|---|
| Auditoría | Cambios y eliminaciones de fotos de comercio/producto en la transacción de negocio, identificadores y actor; no se copian fotos ni hashes al evento. | Inventario de rutas restantes, transiciones automáticas, retención, accesos a base y evidencias externas. |
| Disponibilidad | Probe de solo lectura de /health y /ready con salida JSON y código no cero si falla. | Programar desde un proveedor externo y recibir una alerta de ensayo. |
| Respaldo | Ensayo de restauración de Guardian y comprobador local de hash y antigüedad. | Copia externa cifrada, claves independientes, restauración de prueba y RPO/RTO medidos. |
| Dependencias | Workflow separado Dependency Security para Python y npm de producción, semanal y por PR. | Revisar resultados, vulnerabilidades, fin de soporte y dependencias de desarrollo; cerrar hallazgos. Un fallo de red no equivale a un análisis limpio. |
| Escala | 100.000 consorcios ficticios y 32 consultas concurrentes con 8 workers, incluyendo ruta ASGI real, JWT y control de rol. | Medir HTTP por red en staging, con mezcla de operaciones, datos sintéticos, latencias p95/p99 y errores; no equivale a un millón de clientes concurrentes. |
| Cobros | Piloto ficticio y pruebas existentes de contrato, suscripción, simulación, firma e idempotencia de pagos. | Credenciales sandbox autorizadas, conciliación, devoluciones y revisión de facturación. |
| Legal y primer cliente | Checklist de formalización y contrato borrador; ver PRIMER_CLIENTE_LEGAL.md y LEGAL_COMPLIANCE.md. | Titular y datos fiscales confirmados, revisión profesional, aceptación documentada y alta comercial autorizada. |

## Operación externa sin credenciales
- Ejecutar desde un monitor independiente: `python backend/scripts/check_availability.py https://ORIGEN-AUTORIZADO`. Códigos 0 saludable, 1 degradado, 2 configuración inválida. No sigue redirecciones; no incluye cuerpos, tokens o URL en el resultado. Ensayar alertas y resolución antes de habilitarlas; alertar por fallos consecutivos y recuperación, no por un fallo aislado.
- En máquina autorizada, verificar copia local con `python backend/scripts/verify_backup.py ARCHIVO SHA256_CONFIABLE --max-age-hours 24`. El hash debe llegar por un canal independiente y confiable. No enviar backups ni secretos a GitHub. El hash y la fecha local no prueban autenticidad, cifrado, restaurabilidad ni que la copia sea externa.
- Restaurar únicamente en base descartable y verificar con el ensayo descrito en RESPALDO_RESTAURACION.md. Objetivo inicial sujeto a validación: RPO 24 h, RTO 4 h. Registrar evidencia de ensayo y fecha, sin datos personales.
- El workflow de dependencias no modifica paquetes automáticamente. Investigar hallazgos y aplicar cambios en revisión con CI; nunca ocultar un fallo.

## Formalización y habilitación
1. Confirmar titular, actividad y domicilio fiscal con profesional; consultar ARCA: https://www.arca.gob.ar/facturacion/
2. Revisar inventario de datos, responsable, obligaciones y derechos con asesoramiento. AAIP: https://www.argentina.gob.ar/aaip/datospersonales
3. Revisar disponibilidad de marca y eventual registro con INPI: https://www.argentina.gob.ar/inpi
4. Revisar contrato y política de privacidad, responsabilidades, separación de fondos, condiciones de soporte y resolución de incidentes; no presentar borradores como aprobados.
5. Ensayar cobro/conciliación en sandbox, factura y devolución con datos ficticios. No activar producción ni compartir secretos en chat.
6. Aceptación técnica con primer consorcio de prueba, checklist firmado por responsables, canales de soporte y plan de recuperación. Solo autorizar la contratación real una vez cerradas las puertas aplicables.

La evidencia de CI se consulta en el PR. Los controles externos requieren configuración e intervención del responsable; no se han ejecutado contra producción.

## Primer escaneo de dependencias (PR #26)
La ejecución Dependency Security 52556679851 informó 60 avisos en 3 paquetes Python y dos hallazgos npm (uno alto y uno moderado). Se proponen actualizaciones de dnspython, Pillow, PyJWT y React Router; la nueva ejecución debe validar compatibilidad y reevaluar avisos, incluidos los que no informan versión corregida. No se omiten avisos ni se considera cerrado el riesgo hasta revisar los resultados.
