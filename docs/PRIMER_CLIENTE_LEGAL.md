# AURALOVI — Puerta de lanzamiento legal: primer consorcio

Estado al 26/12/2026. Se inicia formalización en paralelo a validación de producción. No esperar a desarrollar permisos para personal hipotético. No habilitar clientes reales ni cobrar hasta aprobar la puerta de lanzamiento.

## Orden práctico

| Prioridad | Acción | Responsable | Evidencia requerida |
|---|---|---|---|
| 1 | Confirmar en consulta previa el encuadre de SaaS, titularidad, actividades, situación fiscal anterior y régimen aplicable, sin anticipar el alta si aún no corresponde | Fundador + contador | Encuadre y pendientes documentados en privado |
| 2 | Revisar contrato B2B, facultades del administrador, condiciones de pago/baja y protección al consumidor aplicable | Abogado | Contrato y anexos definitivos |
| 3 | Completar identificación, avisos de privacidad, registro de bases si corresponde, instrucciones de tratamiento y transferencias | Fundador + abogado | Política definitiva, inventario y contratos/procedimientos |
| 4 | Probar recepción de soporte y solicitudes de derechos, exportación y baja | Fundador | Solicitudes ficticias con seguimiento y respuestas |
| 5 | Confirmar infraestructura y seguridad, copias y restauración, MFA, permisos y pruebas de pagos | Responsable técnico | Evidencia de pruebas en entorno autorizado |
| 6 | Confirmar identidad marcaria y titularidad del código, dominio y licencias | Fundador + asesor | Informe de antecedentes, titularidad y decisión documentada |
| 7 | Seleccionar consorcio piloto y verificar facultades de quien lo representa; usar solo demostraciones con datos ficticios hasta cumplir las puertas de lanzamiento | Fundador | Presupuesto y documentación de representación |
| 8 | Completar altas fiscales aplicables, incluido Ingresos Brutos, en el momento que corresponda al inicio real de la actividad | Fundador + contador | Constancias vigentes y calendario |
| 9 | Habilitar facturación electrónica y punto de venta; verificar conciliación de las suscripciones | Fundador + contador | Configuración y prueba en entorno permitido |
| 10 | Aprobar explícitamente el lanzamiento, formalizar la contratación, cobrar y emitir factura en los plazos aplicables | Fundador | Contrato, aceptación, factura y conciliación en registros privados |

La revisión fiscal se adelanta; la inscripción, en cambio, se completa antes de comenzar la actividad económica cuando corresponda, no después de recibir el primer pago. Si el inicio se retrasa y aún no existe actividad que deba declararse, revisar la fecha real antes de confirmar el alta. La preparación técnica no justifica postergar una obligación tributaria que ya corresponda. No confundir un presupuesto o demostración ficticia gratuita con una contratación efectiva.

## Consulta contable (primera reunión)

- ¿Conviene comenzar como persona humana y qué condiciones deben cumplirse para optar por monotributo?
- ¿Qué actividad económica corresponde al acceso al software de gestión? ¿Cómo cambia si luego se agrega venta de bienes o delivery?
- ¿Qué tratamiento de Ingresos Brutos corresponde en CABA? AGIP informa integración del régimen simplificado al Monotributo Unificado desde 2026 para quienes cumplen sus condiciones. Evaluar otras jurisdicciones si la actividad excede CABA.
- ¿Cómo inciden la relación de dependencia actual, los ingresos por suscripción y las comisiones de Mercado Pago en el encuadre y las obligaciones? ¿Cómo registrar facturación, reintegros y cobros por separado?
- ¿Qué obligaciones y riesgos cambiarían al incorporar personal o una sociedad? No usar figuras simuladas: documentar actividades, ingresos y relaciones reales.
- ¿Qué facturas, registros, vencimientos y comprobantes debo mantener? ARCA indica que los monotributistas emiten comprobantes electrónicos tipo C para operaciones locales y requieren un punto de venta. Confirmar encuadre antes de aplicarlo.

## Consulta jurídica (primera reunión)

Usar [CONTRATO_CONSORCIOS_BORRADOR.md](CONTRATO_CONSORCIOS_BORRADOR.md) como base. Prioridades: titularidad, representación, alcance contractual, condiciones de baja/reembolsos, responsabilidades, privacidad, tratamiento por cuenta de terceros (art. 25), proveedores y transferencias internacionales, identificación del responsable y política de derechos. Verificar las obligaciones concretas en CABA o donde se comercialice.

No publicar documentos con campos vacíos ni presentar el borrador como asesoramiento definitivo. El correo comercial informado es somosminiloop@gmail.com; gestionar una prueba de recepción y un procedimiento de atención. Los derechos deben gestionarse dentro de los plazos legales aplicables: arts. 14 y 16 de Ley 25.326 (acceso y rectificación/supresión), sin convertir la verificación de identidad en obstáculo.

## Límite de este lanzamiento

Consorcios es SaaS. El dinero de expensas no se trata como ingreso propio y este lanzamiento no contempla custodia/intermediación. Comercio propio y Delivery se mantienen como proyectos separados y no se habilitan ventas/reparto reales hasta verificar sus requisitos fiscales, locales, de alimentos, seguros, transporte y laborales conforme a los hechos. La contratación de personal y sus permisos avanzados se planifican cuando corresponda; no exigen construir un ERP de RR. HH. antes de vender el SaaS.

## Evidencia técnica disponible

- CI de backend y frontend exitosos para `7fda683` (MFA) y `62c3e05` (auditoría de acciones cubiertas).
- Preparación en rama de revisión; MFA no activado, migraciones y auditoría no verificadas en producción.
- El centro legal es una previsualización. No hay autorización comercial ni se declara cumplimiento definitivo.
- Ver [SEGURIDAD_SUPER_ADMIN.md](SEGURIDAD_SUPER_ADMIN.md) y [LANZAMIENTO_CONSORCIOS.md](LANZAMIENTO_CONSORCIOS.md). Permisos avanzados para futuros empleados son mejora futura, no sustituyen aislamiento, recuperación y seguridad del lanzamiento actual.

## Fuentes oficiales consultadas

- ARCA: https://www.arca.gob.ar/monotributo/ayuda/facturacion.asp
- AGIP: https://www.agip.gob.ar/impuestos/regimen-simplificado
- CCyC: https://www.argentina.gob.ar/normativa/nacional/235975/texto
- Ley 25.326: https://www.argentina.gob.ar/normativa/nacional/ley-25326-64790/actualizacion
- AAIP: https://www.argentina.gob.ar/aaip/datospersonales/responsables/obligaciones
- AAIP transferencias: https://www.argentina.gob.ar/transferencias-internacionales

Guardar constancias, actas, identificación, acuerdos firmados y datos tributarios fuera de Git con acceso controlado.

## Piloto de solicitudes legales (backend)

- Desactivado por defecto; `ENABLE_LEGAL_REQUEST_PILOT=true` solo en ambiente local/de desarrollo y con datos ficticios. Producción bloqueada aun si se configura la variable.
- `POST /legal/solicitudes` admite tipos acceso, rectificación, supresión, baja, arrepentimiento y reclamo; retorna una referencia únicamente después de guardar. Solo acepta contactos de prueba en example.com/net/org.
- La bandeja y los cambios de estado requieren Super Admin; los detalles y cambios se auditan sin incluir textos ni correos en la auditoría. Los estados no ejecutan bajas, devoluciones ni eliminaciones automáticas.
- Antes de recibir personas reales faltan habilitación de la interfaz definitiva, verificación de identidad, protección antiabuso, procedimiento y plazos, seguimiento/respuesta al solicitante, conservación, revisión jurídica y validación integral de la migración/seguridad.
- El centro legal público actual continúa marcado como borrador. El piloto no constituye un canal formal habilitado.

### Interfaz del piloto (en revisión)

- El formulario en `/legal` solo se muestra tras verificar la disponibilidad del piloto en el servidor. Registra datos ficticios y muestra exclusivamente el comprobante devuelto por la API; no genera acuses locales ni dispara reintentos automáticos.
- En `/admin/solicitudes-legales` Super Admin puede filtrar, consultar detalles y avanzar el estado de las solicitudes ficticias. El cierre requiere confirmación y no ejecuta acciones legales reales. La auditoría distingue consulta, revisión y cierre.
- Para probarlo, usar solo un entorno de desarrollo local, ejecutar la migración sobre una base descartable y habilitar la variable explícitamente. No colocar datos de clientes ni habilitarlo en producción.
- El hito no habilita aceptación contractual, verificación de identidad, atención real, protección antiabuso de producción, respuestas o plazos legales. Todos continúan pendientes.

### Aceptación contractual de demostración (en revisión)

- Bandera independiente `ENABLE_CONTRACT_ACCEPTANCE_PILOT=false`; bloqueada en producción incluso si se configura como verdadera. Usar solamente una cuenta, consorcio y base descartable de desarrollo.
- En la suscripción del consorcio, el piloto muestra un texto ficticio con versión y huella SHA-256. El administrador técnico debe confirmar explícitamente. No se usa el borrador comercial como si fuera un contrato vigente.
- Cada aceptación retiene el texto exacto, identificadores del consorcio y del usuario autenticado, versión, huella y fecha/UTC del servidor, con referencia persistente. La repetición de la misma aceptación devuelve el recibo anterior; una versión discordante se rechaza.
- El historial API está limitado a las aceptaciones propias del administrador técnico del mismo consorcio; no hay edición ni eliminación de estas evidencias por API. No se registra una firma digital ni se verifica representación legal. No se modifica el flujo de pago, el estado de suscripciones ni el acceso al software.
- Antes del uso comercial: verificar representación, aprobar documentación y anexos definitivos, diseñar conservación y entrega de copia, revisar seguridad y valor probatorio del mecanismo, y aprobar el alta fiscal y contratación. Este piloto no satisface por sí solo estos requisitos.

## Puerta técnica de contratación

El checkout de nuevas suscripciones queda cerrado en el backend hasta aprobar los documentos definitivos e implementar la aceptación comercial y la acreditación del representante. También se bloquea la reutilización de enlaces desde la API; enlaces externos emitidos anteriormente y renovaciones existentes requieren revisión separada. La consulta, cancelación y conciliación de pagos existentes se conservan. La simulación contractual y de pago sigue limitada a los entornos no productivos habilitados. No confundir la aceptación ficticia con autorización comercial.

## Decisiones comerciales del 27/12/2026

El fundador confirmó que contratará inicialmente como persona humana y que la propuesta al primer consorcio será de ARS 320.000 mensuales desde el inicio, sin tarifa escalonada. Ver [ficha comercial del primer cliente](PRIMER_CLIENTE_PROPUESTA.md). Los importes en producción, el checkout y la identidad fiscal no se modificaron. Preparar el anexo individual y revisar el precio final, representación, alcance, soporte, privacidad y condiciones de pago antes de emitir la oferta.


## Documentación visible y actividad del consorcio

- En el panel de cada consorcio, "Documentación y servicio" diferencia biblioteca comunitaria (miembros), suscripción y contrato (administrador técnico) y Centro legal (público). También se enlaza el Centro legal desde el perfil y la navegación Super Admin.
- Los miembros actuales pueden listar y descargar documentos de su consorcio aunque venza la suscripción; publicar y eliminar siguen reservados al administrador técnico con suscripción vigente. No modifica acceso a otros módulos.
- La biblioteca registra las publicaciones y eliminaciones nuevas de forma transaccional en `eventos_documento_consorcio`, con identificadores de archivo, consorcio, actor y fecha del servidor. Historial paginado y reservado al administrador de ese mismo consorcio. No incluye descargas, logins, operaciones anteriores a la migración, contenido documental ni recupera archivos eliminados. Revisar posteriormente conservación y exportación de evidencias.
- El contrato individual definitivo no está disponible: "Mi suscripción y contrato" lo indica y enlaza la información general y la biblioteca; la aceptación de prueba sigue limitada por su bandera. No se activan cobros, clientes ni contratos comerciales.

### Gestor de propuestas individuales (ejercicio funcional)
- Plataforma: /admin/contratos, desde el menú de administración global.
- Destinatario: consorcio → Mi suscripción y contrato → Mi contrato.
- ARS 320.000/mes es el importe inicial de la propuesta de prueba, editable; no configura tarifas ni planes.
- Selección de administrador ficticio activo (example.com/net/org) y consorcio; envío dentro de la aplicación (sin correo externo).
- Texto individual exacto, referencia UUID, SHA-256, emisor, destinatario, fechas UTC, aceptación, rechazo o retiro; descarga de texto y evidencia.
- Una propuesta pendiente por consorcio; vence después de 30 días, puede retirarse; decisiones terminales e idempotentes. No hay eliminación desde la interfaz.
- Requiere ENABLE_CONTRACT_ACCEPTANCE_PILOT en entorno no productivo; no modifica suscripciones, pagos, tarifas ni permisos.
- Antes de activar contratación real: verificar identidad fiscal, representación del consorcio, texto jurídico y anexos definitivos, gestión de cambios y conservación de evidencia, y aprobar el lanzamiento expresamente. La huella no es una firma digital ni acredita por sí sola representación.
