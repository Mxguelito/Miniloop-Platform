# AURALOVI — Respaldo y recuperación de Consorcios

Estado: protocolo propuesto y ensayo automatizado para datos ficticios.
No es un respaldo de producción ni una garantía de continuidad.

## Ensayo verificable

La prueba `test_respaldo_y_restauracion_postgresql` de
`backend/tests/test_migracion_completa.py` utiliza una base PostgreSQL
descartable recién migrada, con usuarios, consorcios, unidades, relaciones,
liquidaciones, expensas, ingresos, documentos binarios y una aceptación
contractual **inventados**. El original se copia con `pg_dump` en formato
custom y se restaura con `pg_restore` en otra base nueva, sin sobrescribir
la original. Compara cantidades y SHA-256 de todas las filas de cada tabla
pública, estado de secuencias y revisiones Alembic; verifica que el original
permanezca intacto. El archivo temporal se elimina al concluir. No se crean
artefactos de backup en GitHub ni se requieren credenciales comerciales.

En CI se utilizan los clientes incluidos en el propio contenedor de servicio
PostgreSQL 16, identificado por GitHub Actions. El archivo custom se transmite
por stdout/stdin sin montar directorios ni instalar paquetes en el runner.
En local, requerir
un servidor desechable PostgreSQL local (localhost/127.0.0.1/::1), herramientas
compatibles, credenciales de prueba explícitas y permisos de creación de bases;
configurar TEST_DATABASE_URL para miniloop_test, sin parámetros adicionales.
Nunca utilizar una base real para ejecutar las pruebas. Desde backend:

```powershell
python -m pytest tests/test_migracion_completa.py -k respaldo_y_restauracion -v
```

Registrar SHA, ejecución de CI, resultado y duración; una coincidencia de
huellas prueba la recuperación del conjunto ensayado, no del servicio
productivo ni de sus archivos externos, permisos de infraestructura, secretos
o configuraciones. El ensayo omite propietarios y ACL de PostgreSQL; deberán
gestionarse separadamente con mínimo privilegio.

## Política de producción a acordar antes del primer cliente

| Control | Propuesta inicial (no configurada) |
|---|---|
| Frecuencia | Una copia automática diaria como mínimo; evaluar recuperación a un punto en el tiempo según actividad y proveedor. |
| Pérdida máxima objetivo (RPO) | Hasta 24 horas como punto de partida, pendiente de aceptación y medición. |
| Tiempo de recuperación objetivo (RTO) | Hasta 4 horas como punto de partida, pendiente de medir con volumen realista. |
| Almacenamiento | Cifrado, acceso restringido, separado de la base y de las credenciales operativas; comprobar que una falla del servicio no elimine sus copias. |
| Retención | Propuesta de 7 copias diarias y 4 semanales, sujeta a requisitos de conservación, supresión y presupuesto. |
| Comprobación | Verificar éxito y frescura de copias cada día; ensayar restauración aislada al menos mensualmente y antes de cambios críticos. |
| Responsable | Fundador/operador autorizado, con acceso individual; definir sustituto y canal de incidentes antes del lanzamiento. |

No prometer esos plazos contractualmente hasta que se prueben y se revise el
acuerdo con el cliente. Las copias incluyen datos sensibles y hashes de
contraseñas; no enviarlas por correo, mensajería ni guardarlas en Git.
Gestionar de forma separada claves, configuración, archivos externos y
cuentas del proveedor; verificar que sean recuperables sin divulgar secretos.

## Procedimiento ante pérdida o corrupción

1. Informar al responsable, limitar escrituras según el incidente y conservar
   evidencia. No borrar la base original ni iniciar una restauración sobre ella.
2. Identificar una copia íntegra anterior al incidente y verificar fecha,
   versión, acceso y procedencia. Registrar la pérdida de datos estimada.
3. Restaurar en infraestructura aislada, con salida hacia pagos, correo y push
   deshabilitada. Verificar esquema, permisos de aplicación, roles por consorcio,
   liquidaciones, recibos, documentos y conciliación con cobros legítimos.
4. Medir duración y pérdida, evaluar el riesgo de reintroducir accesos o datos
   revocados y reconciliar operaciones posteriores. Confirmar con el responsable.
5. Solo con autorización específica, planificar cambio de conexión/retorno,
   monitoreo y comunicación; no automatizar cambios destructivos ni la
   reejecución de webhooks o cobros. Validar de nuevo antes de admitir escrituras.
6. Registrar resultado, problemas y acciones correctivas sin exponer datos
   personales, contraseñas ni copias.

## Puertas pendientes

- Configurar y verificar copias externas del entorno comercial elegido.
- Ensayar recuperación aislada con volumen representativo, permisos y claves
  recuperables (sin datos reales innecesarios).
- Confirmar objetivos de RPO/RTO y responsables; documentar evidencia.
- Validar recuperación de operaciones y controles con el proveedor y los
  requisitos contractuales antes de comenzar a cobrar.

Guardian 08 amplía el ensayo con una fila de auditoría y verifica en la restauración que el trigger rechaza actualizaciones, borrados y truncados. Se comparan nuevamente las huellas después de los intentos. Esto no limita a un administrador privilegiado ni sustituye el respaldo externo.
