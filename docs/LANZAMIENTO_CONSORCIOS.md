# MiniLoop — Lanzamiento de Consorcios: contrato y seguridad

Estado: borrador interno, 26/12/2026. Revisión legal y técnica pendiente. No habilita ventas reales.

## Modelo comercial acordado

Consorcios es el primer servicio de pago (SaaS). Los propietarios pueden utilizar voluntariamente Mercado y Delivery como servicios separados. No condicionar la administración de expensas a compras ni usar datos de morosidad para campañas. No considerar cuentas corrientes o fondos comunitarios como ingresos de MiniLoop. Si se incorpora procesamiento o custodia de expensas, revisar antes el encuadre contractual, contable y regulatorio.

## Borrador de alcance contractual (para revisión profesional)

- Partes: titular legal de MiniLoop, CUIT, domicilio y contacto; consorcio identificado y administrador con facultades acreditadas mediante documentación pertinente. No almacenar documentación personal en Git.
- Objeto: acceso a herramientas de gestión, liquidaciones, registros de cobros, informes y comunicaciones; no sustitución del administrador ni garantía sobre la exactitud de la información que ingresa.
- Precio: plan, unidades incluidas, impuestos, facturación, periodicidad, renovación, modificaciones, procedimiento de cancelación y devolución. Informar antes del consentimiento. No confundir la suscripción con las expensas.
- Acceso: cuentas individuales, roles por consorcio, altas/bajas de usuarios y cambio de administrador con revocación de acceso anterior. Controles verificables antes del lanzamiento.
- Datos: identificar responsables y prestadores por finalidad; limitar uso a instrucciones autorizadas; confidencialidad, subprestadores, ubicación, retención, exportación y supresión según obligaciones aplicables. No reutilizar padrón o deuda para promociones.
- Servicio: disponibilidad y soporte realistas, mantenimiento, restauración, incidentes y continuidad. No prometer disponibilidad ni recuperación en tiempos no ensayados.
- Finalización: informar cómo recuperar documentos y datos, revocar accesos y preservar aquellos registros que corresponda conservar. No imponer renuncia a derechos legales.
- Responsabilidades: revisión jurídica de obligaciones, límites válidos, solución de controversias y vigencia; evitar cláusulas abusivas. Firmar o registrar aceptación de versión definitiva antes de cobros.

## Matriz de privacidad por finalidad (criterios de aceptación, no certificación)

| Dato | Quién debería acceder | Restricción |
|---|---|---|
| Expensas, deuda, comprobantes | Administrador autorizado del mismo consorcio y titular de la unidad cuando corresponda | Sin acceso comercial, de repartidores ni de otros edificios |
| Liquidación común | Miembros autorizados según rol y normativa aplicable | No exponer datos individuales innecesarios |
| Pedido particular | Comprador, vendedor y repartidor asignado según necesidad | Sin visibilidad por el solo rol de administrador del consorcio |
| Suscripción al SaaS | Contratante y personal de plataforma estrictamente autorizado | Separada de dinero de expensas |
| Incidencias de seguridad | Responsable autorizado según caso | Registro restringido, sin credenciales ni datos superfluos |

## Puertas de seguridad previas a producción

- [ ] Verificar autorización por objeto y consorcio para lectura, modificación, descarga, informes y cambio de roles, incluso IDs manipulados y acceso revocado.
- [ ] Revisar acceso de Super Admin, MFA, cuentas individuales, auditoría de operaciones y revisión periódica de privilegios.
- [ ] Confirmar protección de inicio de sesión contra abuso, revocación, recuperación segura y rotación de secretos.
- [ ] Comprobar variables de entorno, CORS restringido, HTTPS y cabeceras en el dominio real; no incluir secretos en logs.
- [ ] Verificar respaldos cifrados y restauración ensayada en entorno aislado; definir pérdida máxima tolerada y recuperación a partir de evidencia.
- [ ] Conciliar cobros de suscripciones y verificar idempotencia, firmas, devoluciones y segregación de fondos.
- [ ] Validar conservación de datos, derecho de acceso/rectificación/supresión, tratamiento por proveedores y obligaciones de registro/transferencia.
- [ ] Comprobar canal de atención, disponibilidad, solicitudes y acuses; correo informado: somosminiloop@gmail.com (recepción aún por verificar).
- [ ] Revisión profesional de términos e identidad, facturación, habilitaciones según actividad y condiciones comerciales.

## Respuesta a incidentes

1. Registrar fecha, alcance aparente, responsable e identificador interno; evitar copiar datos personales o tokens en el reporte.
2. Contener el incidente según impacto (revocar acceso comprometido, rotar credenciales, limitar función afectada), preservar evidencia con acceso restringido.
3. Evaluar consorcios/personas afectados, obligaciones de comunicación y plazos con asesoramiento jurídico, sin demorar contención. No inventar un plazo universal.
4. Recuperar desde fuente verificada, revisar permisos y comprobar integridad; documentar autorización antes de cambios en producción.
5. Registrar causa, medidas, responsables, comunicación y pruebas de no regresión. Mantener evidencia restringida fuera de Git.

## Fuentes y criterios

- Código Civil y Comercial, arts. 2065–2067: representación y deberes del administrador: https://www.argentina.gob.ar/normativa/nacional/235975/texto
- Ley 25.326, especialmente arts. 4, 6, 9, 10, 11 y 25: https://www.argentina.gob.ar/normativa/nacional/ley-25326-64790/actualizacion
- OWASP REST Security: https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html

El middleware de seguridad evita caché HTTP de respuestas por defecto y conserva únicamente la excepción pública explícita de imágenes WebP de comercios/productos sin credenciales. Añade nosniff, DENY y no-referrer. No sustituye autorización, cifrado, revisión de errores no controlados, seguridad de frontend ni verificación de caches gestionadas por aplicaciones. El service worker actual precarga activos de frontend, sin reglas de caché de API; verificar en el entorno real.

## Preparación de segundo factor

Ver [SEGURIDAD_SUPER_ADMIN.md](SEGURIDAD_SUPER_ADMIN.md) para el alcance de TOTP, configuración protegida, recuperación y pasos de activación. Implementado en rama de revisión, desactivado por defecto; el control de acceso de producción sigue pendiente de validación y enrolamiento.
