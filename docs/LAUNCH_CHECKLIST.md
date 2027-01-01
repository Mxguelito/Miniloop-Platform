# AURALOVI — Hoja de Ruta de Lanzamiento

## Estado inicial

Fecha: 15/12/2026.

Producto prioritario: Consorcios.

Objetivo: incorporar el primer cliente de pago cumpliendo las obligaciones legales, fiscales, comerciales y tecnológicas aplicables.

## Hito 1 — Desarrollo

- [x] Backend FastAPI.
- [x] Frontend React.
- [x] PostgreSQL.
- [x] Autenticación JWT.
- [x] Roles y permisos.
- [x] Módulo Consorcios.
- [x] Sistema de suscripciones.
- [x] Integración con Mercado Pago.
- [x] Renovación y cancelación.
- [x] Docker Compose.
- [x] Pruebas automatizadas.
- [x] Separación de entornos.

Estos avances no constituyen una certificación de seguridad ni preparación comercial definitiva.

## Hito 2 — Documentación empresarial

- [x] Definir principios empresariales.
- [x] Incorporar AGENTS.md.
- [x] Incorporar BUSINESS_MANUAL.md.
- [x] Incorporar LEGAL_COMPLIANCE.md.
- [x] Incorporar FINANCIAL_MANAGEMENT.md.
- [x] Incorporar LAUNCH_CHECKLIST.md.
- [x] Revisar y versionar documentación.

## Hito 3 — Entorno de demostración

Siguiente prioridad tecnológica.

- [ ] Verificar condiciones vigentes del plan gratuito de Render.
- [ ] Publicar PostgreSQL de demostración.
- [ ] Publicar backend.
- [ ] Publicar frontend.
- [ ] Configurar variables de entorno.
- [ ] Verificar HTTPS y CORS.
- [ ] Aplicar migraciones.
- [ ] Configurar datos ficticios.
- [ ] Validar navegación y operaciones principales.
- [ ] Restringir acceso al entorno de pruebas.
- [ ] Mantener deshabilitados los cobros reales.

No incorporar información personal real ni clientes comerciales en esta etapa.

## Hito 4 — Formalización empresarial

Puede avanzar en paralelo con el entorno de demostración.

- [ ] Recuperar clave fiscal.
- [ ] Consultar a un contador.
- [ ] Determinar régimen fiscal.
- [ ] Completar inscripciones aplicables.
- [ ] Habilitar facturación electrónica.
- [ ] Completar evaluación marcaria.
- [ ] Solicitar registro de marca.
- [ ] Comprar dominio.
- [ ] Preparar contratos.
- [ ] Preparar términos y condiciones.
- [ ] Preparar política de privacidad.
- [ ] Configurar administración financiera.

Consultar LEGAL_COMPLIANCE.md para el detalle.

## Hito 5 — Preparación de producción

- [ ] Seleccionar infraestructura comercial.
- [ ] Configurar dominio y HTTPS.
- [ ] Configurar credenciales seguras.
- [ ] Activar doble factor en cuentas administrativas.
- [ ] Verificar aislamiento entre consorcios.
- [ ] Revisar vulnerabilidades críticas.
- [ ] Configurar protección contra abuso.
- [ ] Configurar backups externos.
- [ ] Probar restauración de datos.
- [ ] Configurar monitoreo.
- [ ] Preparar procedimiento ante incidentes.
- [ ] Validar migraciones de producción.
- [ ] Ejecutar pruebas críticas pendientes.

## Hito 6 — Validación comercial

- [ ] Configurar cuenta comercial de Mercado Pago.
- [ ] Validar webhooks.
- [ ] Validar cobros y activaciones.
- [ ] Validar renovaciones y cancelaciones.
- [ ] Validar idempotencia y concurrencia.
- [ ] Validar pagos tardíos y devoluciones.
- [ ] Verificar conciliación de cobros.
- [ ] Verificar emisión de facturas.
- [ ] Definir precios definitivos.
- [ ] Definir soporte y atención al cliente.

## Hito 7 — Primer cliente

- [ ] Preparar demostración comercial.
- [ ] Contactar administradores.
- [ ] Conseguir consorcio piloto.
- [ ] Confirmar requisitos legales y fiscales aplicables.
- [ ] Formalizar contratación.
- [ ] Incorporar cliente.
- [ ] Activar suscripción comercial.
- [ ] Emitir factura.
- [ ] Registrar ingreso.
- [ ] Separar reserva fiscal.
- [ ] Realizar seguimiento de satisfacción.

## Hito 8 — Crecimiento

- [ ] Consolidar ingresos recurrentes.
- [ ] Medir rentabilidad.
- [ ] Evaluar estructura societaria.
- [ ] Fortalecer protección patrimonial.
- [ ] Ampliar infraestructura según demanda.
- [ ] Evaluar nuevos módulos.
- [ ] Evaluar expansión geográfica.

## Condición de lanzamiento

No habilitar clientes reales ni cobros comerciales hasta verificar los requisitos críticos aplicables.

Las mejoras no esenciales deberán postergarse para evitar retrasos innecesarios.

## Registro de avances

Actualizar este documento al finalizar cada hito.

Registrar decisiones, evidencias, riesgos pendientes y próximo paso.

No repetir tareas completadas salvo que exista una razón técnica, legal o comercial justificada.

### 22/12/2026 — Privacidad de reconocimientos

- Se verificó el CI del commit `8cb72eb`: Backend CI y Frontend CI exitosos.
- Se agregaron pruebas de ranking voluntario con consultas reales sobre una base SQLite temporal: aislamiento entre consorcios, consentimiento, revocación, reasignación de unidad y acceso sin unidad.
- Las respuestas de reconocimientos incluyen `Cache-Control: private, no-store`; se verifica desde las rutas HTTP.
- Verificación local: 396 pruebas exitosas y 7 omitidas (integración PostgreSQL no configurada).
- Pendiente: comprobar el nuevo CI con PostgreSQL, aplicar migraciones en el entorno local y validar manualmente liquidaciones y reconocimientos con datos ficticios antes de avanzar hacia una demostración comercial.

### Gestión de cobranzas y cuentas corrientes — H01 a H05

- [x] Consulta de capital emitido, pagado y pendiente por unidad, acumulado entre períodos.
- [x] Listado administrativo ordenado por saldo, búsqueda y filtro de unidades con deuda.
- [x] Consulta privada de la propia unidad e historial de expensas, sin modificar los registros existentes.
- [x] Pruebas automatizadas de importes decimales, actualización de saldos tras pago, permisos, suscripción, aislamiento y caché privada.
- [x] H02 — Vencimiento explícito: no inferir mora solamente a partir del período de la expensa.
- [x] H03 — Recargos: porcentaje elegido por administrador, base de capital vencido, motivo, período de aplicación, respaldo y protección contra duplicados; sin capitalización automática.
- [x] H04 — Cobros parciales y completos de capital y recargos, con ingreso vinculado e idempotencia; anulación justificada de recargos sin cobros. Las reversas de cobros ya registrados quedan fuera de este alcance.
- [x] H05 — Estado de cuenta PDF y conciliación con cierres históricos sin reescribirlos.
- [ ] Validación manual con datos ficticios y revisión de condiciones de cobranza de cada consorcio antes del uso comercial.

La migración e62b89d01f34 conserva expensas existentes, inicializa el capital pagado histórico y deja vencimientos anteriores sin fecha hasta que el administrador los indique. El recargo es manual, porcentual, sobre capital vencido pendiente; no se aplica sobre otros recargos. Se permite un recargo activo de cada tipo por expensa y mes de aplicación. La tasa de hasta 100% es un límite técnico, no autorización normativa. No se cambian vencimientos ya asignados ni se anulan recargos con cobros. El administrador registra cobros efectivamente recibidos con fecha actual, no se ordenan transferencias ni se cambian cierres anteriores.

Validación local: 413 pruebas aprobadas, 8 omitidas por ausencia de PostgreSQL de integración (incluida la prueba de la nueva migración), compilación de frontend exitosa y SQL de la migración generado. Pendiente verificación CI PostgreSQL y prueba funcional manual. No se debe interpretar el capital pendiente como efectivo recibido ni como mora sin vencimiento registrado.

### 23/12/2026 — Endurecimiento de cobranzas

- La aplicación de recargos exige una vista previa que coincida con el período, unidades, expensas, capital, porcentaje y motivo. Se rechazan cambios aunque el total sea idéntico.
- La vista previa desglosa cada expensa; los cobros identifican la unidad y el concepto y los PDF vinculan recargos y pagos al historial.
- Se incorporó una guía de aceptación con datos ficticios: [COBRANZAS_ACCEPTANCE.md](COBRANZAS_ACCEPTANCE.md).
- Validación local: 416 pruebas aprobadas, 8 omitidas (PostgreSQL de integración no configurado); compilación de frontend exitosa. Sin migraciones nuevas.
- Pendiente: CI PostgreSQL del nuevo cambio y validación funcional en el navegador, incluido móvil. No se declara listo para producción.

### 23/12/2026 — Comercio comunitario MVP

- H06 de cobranzas: commit b2a9a7f, Backend CI y Frontend CI exitosos.
- Se inicia una integración acotada de comercio a solicitud del fundador, sin cambiar la prioridad comercial de Consorcios.
- Directorio voluntario por zona registrada, configuración solo del administrador y lectura para miembros con acceso vigente.
- Se reutilizan catálogo, pedidos y stock; el panel de comercio incluye métricas de actividad, no ingresos confirmados. Sin intercambio de padrón ni datos de expensas.
- La creación de pedidos bloquea comercio y productos para evitar vender simultáneamente el mismo stock; concurrencia integral de cancelaciones y ediciones de stock pendiente.
- Guía y alcance: [COMERCIO_COMUNITARIO_MVP.md](COMERCIO_COMUNITARIO_MVP.md).
- Verificación local: 423 pruebas aprobadas y 10 omitidas (PostgreSQL no configurado), compilación frontend exitosa, SQL de nueva migración generado.
- Pendiente: CI PostgreSQL, prueba funcional manual con datos ficticios y validación del lanzamiento. No se habilitan cobros ni clientes reales.

### 23/12/2026 — Operación comercial C02-C03

- Directorio comunitario: commit 2f10e4e, Backend CI y Frontend CI exitosos.
- Se cerró acceso no autorizado a mutaciones de productos y se agregó comprobación de stock esperado.
- Los pedidos nuevos desde el frontend incluyen una clave de idempotencia y precio esperado; se bloquean estado y productos en transiciones y restauración de stock. Retiro probado con cancelación y entrega.
- Nuevo registro de ventas presenciales cobradas, con stock compartido, precios históricos, día local, medios de cobro y anulación justificada del día. No procesa pagos ni reembolsos.
- Guía y límites: [COMERCIO_COMUNITARIO_MVP.md](COMERCIO_COMUNITARIO_MVP.md).
- Verificación local: 430 pruebas aprobadas, 12 omitidas (PostgreSQL no configurado), compilación frontend exitosa. Revisión a84e26b13f57.
- Pendiente: CI PostgreSQL (migración y carrera entre pedido y venta), validación funcional visual, revisión de Delivery y requisitos comerciales/fiscales antes de clientes reales.

### 24/12/2026 — Resumen y stock C04-C05

- C02-C03: commit 0d147fc, Backend CI y Frontend CI exitosos.
- Resumen por período con cobros presenciales, medios, ticket promedio, evolución
  diaria y productos más vendidos; pedidos online separados de dinero recibido.
- Alertas de stock actual con umbral ajustable y acceso exclusivo del propietario.
- Validación local: 432 pruebas aprobadas, 12 omitidas (PostgreSQL de integración
  no configurado); compilación frontend exitosa. Sin nuevas migraciones.
- Pendiente: CI de este hito y aceptación manual de la nueva pantalla con datos
  ficticios. No habilita clientes reales ni acredita preparación comercial.

### 24/12/2026 — Beneficios del barrio C06

- C04-C05: commit 36f3a28, Backend CI y Frontend CI exitosos.
- Publicación de una oferta presencial por comercio con fechas, condiciones y
  pausa; visible solo a miembros autorizados de la zona activa correspondiente.
- No se alteran precios, pedidos ni cobros; sin datos privados de residentes.
- Validación local: 435 pruebas aprobadas, 13 omitidas por falta de PostgreSQL
  de integración; compilación frontend exitosa. Migración b95f37c24a68 probada
  en SQLite y SQL PostgreSQL generado; prueba PostgreSQL incluida para CI.
- Pendiente CI de este hito, revisión funcional y visual con datos ficticios.
  Sin descuentos integrados ni autorización de lanzamiento comercial.

### 24/12/2026 — Fidelidad C07

- C06: commit f94088e, Backend CI y Frontend CI exitosos.
- Oferta general o beneficio de fidelidad según número de pedidos online entregados
  del cliente; progreso privado y código de un solo uso por versión de publicación.
- Validación y confirmación solo del dueño; bloqueo del comercio y rechazo de
  canje duplicado. No se registran pagos ni descuentos automáticos.
- Validación local: 436 pruebas aprobadas, 15 omitidas por falta de PostgreSQL
  de integración. Frontend compilado; SQL PostgreSQL de migración c06a48d35b79
  generado. Pruebas de migración y carrera de canje incluidas para CI.
- Pendiente CI del hito y prueba integral con navegador, móvil y datos ficticios.
  No constituye autorización de puesta en producción.

### 24/12/2026 — Experiencia de compra y Delivery C08A

- C07 publicado en main: 893898c. CI pendiente de confirmar al cierre de esta revisión.
- Catálogo agregado por producto con búsqueda, orden y paginación; directorio
  comunitario aislado por zona y permisos. Navegación al producto y carrito.
- Cotización previa con costo explícito, protección contra cambio de tarifa,
  disponibilidad orientativa, total consistente entre pedido y entrega.
- Cerrado acceso a detalles de entregas de terceros; estado de envío para el dueño
  del pedido y resolución ante falta de repartidor, con bloqueos y control de stock.
- Validación local: 439 pruebas aprobadas, 16 omitidas por falta de PostgreSQL
  de integración; frontend compilado. Sin migraciones nuevas.
- Pendiente CI, prueba funcional visual, cobertura de destino, recorrido completo
  del repartidor e incidencias, política de precios, gestión de medios de pago
  y revisión de requisitos de lanzamiento. Piloto online solo con datos ficticios
  y entorno de pruebas, previa aprobación; no producción.


### 24/12/2026 — Catálogo y presentación C08B

- C07 (`893898c`) y C08A (`34baa23`) publicados en main: ambos con Backend CI
  y Frontend CI exitosos.
- Ficha enriquecida, foto opcional aportada por el negocio, filtros por categoría,
  diseño adaptable de las fichas y gestión comercial con edición y vista previa.
- Foto optimizada y sin metadatos; validación de formatos/dimensiones y propiedad,
  almacenamiento separado y lectura pública limitada a productos/comercios activos.
- Validación local: 441 pruebas aprobadas, 17 omitidas por falta de PostgreSQL
  de integración; compilación frontend exitosa; migración d17b59e46c80 probada
  en SQLite y SQL generado para PostgreSQL. Prueba PostgreSQL incluida para CI.
- Pendiente revisión visual real (Chromium no disponible en el entorno), CI,
  prueba integral con datos ficticios, límites de almacenamiento/carga para
  producción, moderación, soporte, respaldo/restauración y requisitos de lanzamiento.
- Hito preparado para revisión y aprobación, no publicado ni desplegado.

### 24/12/2026 — Compras recurrentes y seguimiento C08C

- C08B publicado en main: `180d962`; Backend CI (51522592573) y Frontend CI
  (51522592513) completos y exitosos.
- Favoritos privados por cuenta, filtro de catálogo y visibilidad de stock agotado
  para productos activos guardados, límite y limpieza voluntaria de inactivos.
- Recompra de pedidos entregados: propuesta explícita de cantidades y precio
  vigentes, sin crear pedidos ni reutilizar dirección automáticamente.
- Seguimiento del envío por etapas y actualización cada 15 s en pantalla visible;
  sin ubicaciones, temporizadores de entrega ficticios ni confirmación de cobertura.
- Validación local: 444 pruebas de backend aprobadas, 18 omitidas por falta de
  PostgreSQL de integración; cinco pruebas frontend aprobadas y compilación exitosa.
  Migración e28c70f3a591 verificada en SQLite y SQL PostgreSQL generado; caso
  PostgreSQL incluido para CI. Frontend CI incorpora pruebas unitarias de recompra
  y mapeo de etapas de entrega.
- Pendiente publicación de este hito previa aprobación, CI, prueba visual real
  (entorno sin Chromium), aceptación integrada con PostgreSQL y datos ficticios,
  cobertura de destino y recorrido completo de Delivery, soporte y pagos, y
  requisitos de lanzamiento. No se ha desplegado en producción.

### 24/12/2026 — Operación Delivery C09A

- C08C (`db40018`) publicado en main; Backend CI (51573470832) y Frontend CI
  (51573470736) exitosos.
- Cotización con elegibilidad por comprador, comercio, zona y repartidor;
  protección de jornada/asignación concurrente, códigos renovados en reasignación,
  transiciones bloqueadas y restauración de stock con bloqueos.
- Confirmación de zona declarada en checkout (compatible con API anterior);
  datos de retiro comercial para repartidores, sin domicilio en ofertas;
  actualización de oportunidades y no almacenamiento en caché de códigos.
- Validación local: 447 pruebas aprobadas, 19 omitidas por falta de PostgreSQL de
  integración. Cinco pruebas frontend y compilación exitosas. Sin migración nueva.
  Prueba completa de API y devolución local exitosa; carrera PostgreSQL incluida.
- Pendiente aprobación de commit, CI de C09A, revisión visual en navegador real,
  prueba integral en tres dispositivos/sesiones, cobertura efectiva, sostenibilidad
  de tarifas, incidencias adicionales, soporte, pagos y requisitos de producción.

### 24/12/2026 — Confianza y análisis comercial C10

- C09A publicado en main: f814d1c; Backend CI (51577676048) y Frontend CI
  (51577675934) completos y exitosos.
- Valoración numérica de pedidos entregados, control de titularidad, edición
  y retiro, promedio por comprador y umbral de tres compradores distintos.
- Resumen comercial privado con recurrencia y productos más pedidos online,
  separados de ventas presenciales y de cobros confirmados.
- Validación local: 449 pruebas backend aprobadas, 20 omitidas por falta de
  PostgreSQL de integración; cinco pruebas frontend aprobadas, compilación
  exitosa. Migración f39d81a2b602 probada en SQLite y SQL PostgreSQL generado.
- Protocolo de aceptación ficticia en docs/PILOTO_FICTICIO.md. Pendientes:
  aprobación y publicación de C10, CI PostgreSQL, prueba de migración completa
  desde una base vacía, revisión visual real y recorrido integrado por roles.
  No hay despliegue online ni habilitación de pagos reales.

### 24/12/2026 — Descubrimiento móvil y preparación de piloto C11

- C10 publicado en main: adcb045. Backend CI (51596197621) y Frontend CI
  (51596197800) completos y exitosos.
- Catálogo móvil: búsqueda automática con espera de 400 ms, cancelación de
  consultas anteriores, categorías rápidas obtenidas del catálogo, selector
  completo cuando existe más variedad, estados de carga y controles táctiles.
  Guardar favoritos desde Explorar conserva la página actual.
- API: /health sigue siendo liveness; /ready devuelve 200 solamente cuando
  la base responde y las revisiones corresponden al código, 503 en caso contrario,
  sin información sensible ni caché. Compose espera el backend saludable para
  arrancar el frontend. No aplica migraciones automáticamente.
- Se generó la cadena completa de SQL PostgreSQL hasta f39d81a2b602. Se agregó
  una prueba de migración desde cero en base temporal separada para CI, con
  limpieza al finalizar. No modifica la base miniloop_test original.
- Validación local: 457 pruebas aprobadas, 21 omitidas (incluida la nueva
  migración desde cero). Cinco pruebas frontend aprobadas; compilación y
  validación sintáctica de Compose exitosas. Se intentó levantar PostgreSQL
  temporal, pero el entorno no permite crear los sockets necesarios.
- Pendiente: aprobación, publicación y CI de C11; migraciones completas reales,
  prueba Docker Compose, revisión visual en dispositivos, recorrido integrado
  ficticio y acceso restringido antes de una demostración online.

### C11 — Revisión móvil del Mercado (capturas del fundador)

- Rediseño acotado a /comercios: navegación de tres vistas (Productos,
  Comercios, Mi negocio), acceso a pedidos, cabecera compacta, tarjetas
  horizontales, estados vacíos sin ilustraciones gigantes y estética
  consistente con el catálogo. Conserva fotos reales de productos.
- Directorio, zonas y gestión del dueño se consultan independientemente.
  No se hacen consultas de pedidos del comerciante al explorar como cliente;
  un fallo de pedidos no se convierte en cero. Los formularios informan si no
  hay zonas activas o si falla la consulta; el registro bloquea envíos repetidos
  mientras está en curso.
- El directorio general publica negocios activos en zonas activas, incluidos
  negocios que pausaron pedidos. Los comercios históricos sin zona no aparecen
  en la exploración, pero conservan gestión propia. No se borraron datos ni se
  tocaron permisos de consorcios; se exige rol PROPIETARIO para modificar
  disponibilidad y para la lista privada de gestión. No se verificó la base
  de Render ni se diagnosticó la causa concreta de las pantallas vacías.
- Validación local conjunta de C11: 462 pruebas backend aprobadas, 21 omitidas
  por falta de PostgreSQL de integración; siete pruebas frontend aprobadas
  (incluye búsqueda sin acentos y combinación de filtros). Compilación exitosa.
  Pendiente aprobación, CI, revisión visual en el iPhone y prueba de datos
  ficticios en un entorno aislado. No se realizó despliegue.

### C12 — Detalle comercial y compra móvil

- C11 publicado en main: 699c6a0. Backend CI (51598800947) y Frontend CI
  (51598800945) exitosos; 483 pruebas PostgreSQL aprobadas sin omisiones;
  migración desde base vacía aprobada.
- Cabecera compacta consistente con Mercado, acceso a pedidos, retorno al
  directorio, estado real de recepción y barra de subtotal visible mientras
  el carrito queda fuera de pantalla. La barra no incluye el envío.
- Se mantiene la confirmación explícita, cotización y protección de reintentos.
  Si falla la actualización de existencias tras crear un pedido, se conserva
  la confirmación y se bloquean nuevas compras en esa vista hasta refrescar
  el catálogo. Un fallo de carga inicial ofrece reintento.
- Validación local: nueve pruebas frontend aprobadas, incluidas dos de actualización
  segura del catálogo; compilación exitosa. Pendiente CI y revisión visual en
  iPhone. No se realizó despliegue comercial.

### C13 — Alta de zonas comerciales

- Se agrega alta y listado de zonas para superadministradores, sin migración
  nueva. Panel accesible desde Administración; selector de zonas público
  sin caché. Sin GPS, geocodificación ni alta automática de datos reales.
- Prueba de flujo desde catálogo vacío a registro de comercio, validaciones
  y permisos. Test PostgreSQL para alta concurrente y duplicados.
- Validación local: 463 pruebas backend aprobadas, 22 omitidas sin PostgreSQL;
  nueve pruebas frontend aprobadas y compilación exitosa. Pendiente publicación,
  CI y revisión del panel en dispositivo real; no se modificó ninguna base desplegada.

### C14 — Centro de control del propietario de AURALOVI

- C13 publicado en main: 161136e. Backend y Frontend CI exitosos;
  485 pruebas backend aprobadas en PostgreSQL.
- Resumen operativo privado para el rol SUPER_ADMIN, estadísticas existentes
  preservadas y accesos a zonas e incidencias. Cobros de suscripción separados
  de fondos de consorcios y de ganancias netas.
- Comando offline con simulación para habilitar la primera cuenta del dueño;
  no crea una cuenta ni modifica roles en una base desplegada. Sin migración.
- Guía de acceso y alcance: docs/ADMINISTRACION_PLATAFORMA.md.
- Pendiente revisión visual y prueba del acceso en un entorno autorizado.
- Validación local: 465 pruebas backend aprobadas; 23 pruebas de PostgreSQL
  de integración pendientes (incluye concurrencia de alta del primer dueño).
  Nueve pruebas frontend aprobadas y compilación exitosa.

### C15 — Registros e inteligencia del superadministrador

- C14 publicado: 17ed5ec, 488 pruebas backend PostgreSQL aprobadas; CI frontend exitoso.
- Registros por área con búsqueda, paginación, filtros y detalle de alertas;
  análisis estadísticos mensuales integrados sin perder las visualizaciones
  anteriores. Separación de cobros propios, importes comerciales y fondos ajenos.
- Sin cambios de esquema ni despliegue comercial. Pendiente prueba visual real
  y verificación del acceso en la cuenta autorizada.
- Validación local: 466 pruebas backend aprobadas, 24 omitidas por ausencia
  de PostgreSQL de integración; 11 pruebas frontend aprobadas y compilación
  exitosa. CI PostgreSQL pendiente al publicar.

### C16 — Cobranza guiada y experiencia móvil

- C15 publicado: 8adc01b; 490 pruebas backend aprobadas en PostgreSQL.
- Expensas y deudas: resumen por saldo, fechas pendientes por período real,
  guía de intereses/multas, ejemplo ficticio y vista previa exacta del servidor
  antes de confirmar. No se preselecciona una tasa ni se generan recargos
  automáticamente. Se mantienen permisos, historial, cobros y PDF existentes.
- Comercios del barrio, pedidos y Delivery: navegación más compacta, contraste,
  estados vacíos y errores diferenciados; operaciones de entrega priorizadas.
  La creación de zonas reales continúa siendo responsabilidad del SUPER_ADMIN.
- Sin migraciones ni cambios sobre datos reales. Validación local: 467 pruebas
  backend aprobadas, 24 omitidas (integración PostgreSQL); 13 pruebas frontend
  aprobadas y compilación exitosa. Revisión visual con navegador local no
  disponible (ejecutable Chromium ausente); pendiente prueba en el dispositivo.

### C17 — Identidades de módulos y centro de actividad

- C16 publicado en main: 5e9e30a, Backend y Frontend CI exitosos.
- Centro de actividad de solo lectura con GET /actividad autenticado y
  Cache-Control privado: estados de pedidos propios y de comercios donde se
  es propietario, ventas presenciales recientes, avisos comunitarios sin leer,
  solicitudes autorizadas, expensas propias y cobranza del administrador,
  entrega activa y oportunidades elegibles. No devuelve direcciones, cuerpos
  de avisos, datos personales de terceros, códigos ni importes.
- Consulta cada 30 segundos con la app visible, también al volver al foco.
  Avisos vistos se recuerdan por cuenta en ese navegador; las tareas pendientes
  no desaparecen por marcar visto. Sonido original generado, corto, opt-in,
  sin reproducción al cargar el historial y con intervalo de cortesía.
- MVP de estado operativo, no un registro de eventos persistente: se incluyen
  estados abiertos y resultados recientes (30 días según creación/actualización
  disponible), hasta 100 por consulta de tipo, con aviso si se supera el límite.
  No hay push de fondo ni garantía de estados intermedios entre consultas,
  sincronización de lecturas entre dispositivos ni histórico independiente.
  Pendiente: eventos transaccionales persistentes, lecturas servidor y Web Push
  con consentimiento, pruebas de permisos, iOS y entrega real.
- Identidad azul (comercio), naranja (pedidos), verde (consorcio), magenta
  (delivery); navegación consistente, imágenes 3D existentes y secciones
  reorganizadas. Se conserva el carrito y las rutas originales.
- Sin migración ni cambios en la base desplegada. Pruebas locales: 468 backend
  aprobadas, 24 omitidas (integración PostgreSQL), 17 frontend aprobadas,
  compilación exitosa. No fue posible renderizar en Chromium local (binario
  ausente), pendiente revisión en iPhone; sonido decodificado y niveles
  medidos, escucha humana no verificada en este entorno.


### 26/12/2026 — Preparación legal y seguridad de Consorcios

- Borrador contractual y matriz de privacidad por finalidad: [LANZAMIENTO_CONSORCIOS.md](LANZAMIENTO_CONSORCIOS.md). Se mantiene Consorcios como prioridad comercial; compras y reparto voluntarios.
- Centro legal de previsualización ampliado con suscripciones, separación de datos y seguridad de cuenta.
- Middleware HTTP: no-store por defecto, excepción explícita para fotos públicas WebP sin credenciales; cabeceras nosniff, DENY y no-referrer. Ocho pruebas ASGI locales aprobadas.
- Pendientes: integración de aplicación completa y PostgreSQL en CI, prueba visual, identidad contractual, revisión jurídica, recepción del correo, controles de autorización, MFA, restauración y canales formales. No desplegar ni habilitar clientes/cobros reales por este avance.

### 26/12/2026 — Segundo factor de Super Admin (preparación)

- TOTP individual configurable, validación de sesión bajo política activa, contadores persistentes con bloqueo de fila y formulario de ingreso. La migración agrega únicamente columnas anulables; no activa MFA ni modifica datos existentes. Guía: [SEGURIDAD_SUPER_ADMIN.md](SEGURIDAD_SUPER_ADMIN.md).
- Ocho pruebas locales de núcleo TOTP/JWT aprobadas. Pruebas integrales de login, concurrencia PostgreSQL y migración agregadas, pendientes de CI completo. Activación expresa, enrolamiento, revisión de secretos/recuperación y verificación de infraestructura pendientes.
- Se conserva el bloqueo de lanzamiento comercial. No rotar claves o activar la política sin autorización específica.

- CI del commit anterior `2d045e1` (centro legal y cabeceras): Backend CI y Frontend CI completados correctamente.

### 26/12/2026 — Paso a formalización del primer consorcio

- CI de MFA (`7fda683`) y auditoría transaccional de zonas, soporte y Delivery (`62c3e05`): Backend CI y Frontend CI exitosos. La rama de revisión no equivale a un despliegue.
- Nuevo [borrador contractual con anexos comercial y de datos](CONTRATO_CONSORCIOS_BORRADOR.md); [plan de formalización](PRIMER_CLIENTE_LEGAL.md) con responsables y evidencias.
- Se prioriza terminar las puertas obligatorias de lanzamiento en paralelo a la formalización. No agregar gestión avanzada de empleados hasta que exista necesidad comercial. Sin habilitación comercial, cobros ni cambios en producción.

### 26/12/2026 — Contratación ficticia y recuperación

- Commit `4ae0687`: Backend CI (51929709452) y Frontend CI (51929709436)
  exitosos. Incluye cadena de migraciones y contratación simulada mediante
  API con JWT y pruebas de aislamiento, sin cobro externo.
- Se incorpora ensayo de pg_dump/pg_restore en dos bases descartables,
  comparando huellas de tablas, secuencias y revisiones. Guía operativa y
  objetivos iniciales en [RESPALDO_RESTAURACION.md](RESPALDO_RESTAURACION.md).
- Pendientes: verificar CI de este cambio, aceptación visual del piloto,
  configuración de copias externas cifradas, recuperación en entorno
  comercial y revisión de requisitos legales, fiscales y contractuales.
  No se marca como completado el respaldo de producción ni se activa cobro.

### 26/12/2026 — Corrección del entorno CI de respaldo

- Backend CI #177 del commit `7d62e52` (51996540877) falló antes de pytest:
  el runner no encontró el paquete postgresql-client-16. Frontend CI #111
  exitoso. El resultado no acredita ni descarta la restauración.
- Se reutilizan pg_dump y pg_restore del contenedor de servicio PostgreSQL 16
  con transferencia binaria por stdin/stdout; no se omite el ensayo ni se
  cambian los controles de integridad. Nuevo CI pendiente.


### 27/12/2026 — Centro de seguridad y auditoría

- Super Admin: Seguridad y auditoría (/admin/auditoria), filtro por acción, usuario y consorcio. El administrador de consorcio puede consultar exclusivamente su propio historial desde Documentación y servicio (/consorcios/:id/auditoria), incluso con suscripción vencida.
- Accesos confirmados, cobros de capital/recargos, pagos completos, comprobantes, vencimientos, recargos, membresías, liquidaciones, documentos y propuestas de prueba registrados por identificadores y fecha UTC; los registros de dominio se confirman en la misma transacción que la operación. No se almacenan contraseñas, tokens, archivos ni motivos privados.
- Migración aditiva, sin retroactividad y sin borrado desde la API. No acredita una bitácora inviolable ante administradores de la base. Quedan pendientes política de conservación, revisión de permisos y datos, alertas/intentos fallidos, revocación de sesiones y revisión de otras mutaciones (por ejemplo gastos/ingresos manuales). No se habilitan cobros ni lanzamiento comercial.

### 27/12/2026 — Revocación de sesiones y aceptación integral

- Revocación voluntaria desde Mi perfil: generación de sesión persistente,
  invalida JWT previos para nuevas solicitudes de la misma cuenta, incluso JWT
  antiguos sin generación (generación cero). No cancela solicitudes ya en curso,
  cambia contraseña ni revoca suscripciones push. Registrar la revocación en
  auditoría; no almacenar tokens. Migración aditiva.
- Señal de acceso no completado en log del servidor, agregable por estado HTTP
  (401/403/429, incluye MFA pendiente); sin email, contraseña, IP ni token en
  esa señal. No constituye una alerta, bloqueo de fuerza bruta ni historial
  persistente; pendientes retención, monitoreo operativo y alertas.
- [Prueba integral de aceptación](PRUEBA_INTEGRAL_CONSORCIOS.md) para verificar
  documentación, privacidad, oferta ficticia, control de permisos y seguridad.
  Frontend: compilación y 51 pruebas locales aprobadas. Backend: compilación
  Python exitosa; CI completo pendiente. No hay despliegue comercial.

### 28/12/2026 — Sentinel: cobertura de operaciones del consorcio

- Alta de consorcio, vinculación y desvinculación de barrio, ingresos manuales y gastos: eventos por identificador y fecha, en la misma transacción que la operación. Los cambios de barrio registran la salida de la zona anterior y el ingreso a la nueva; repetir la configuración no genera eventos ficticios.
- El registro continúa accesible desde la auditoría global y, únicamente para administradores autorizados, desde el historial del propio consorcio. No se copian montos, conceptos, direcciones ni credenciales a la bitácora.
- Pruebas de autorización, alcance, cambios reales y rollback agregado. La cobertura no es retroactiva ni completa.
- Pendientes: inventario de otras mutaciones (seguridad, comercio, pedidos, Delivery y pagos externos), identidad histórica, agregados temporales y gráficos lineales, retención e integridad operativa. Sin activación comercial ni cambios en datos existentes.

### Guardian 07 — monitoreo interno

Panel de rendimiento por proceso y ventana de 60 minutos: ver [GUARDIAN_07.md](GUARDIAN_07.md). Se mantiene pendiente el monitoreo externo y agregado, las alertas verificadas y las pruebas de producción.

### Guardian 08–12 — preparación integral

Ver [GUARDIAN_08_12.md](GUARDIAN_08_12.md). Se amplían las comprobaciones de recuperación de auditoría, permisos con sesiones firmadas, capacidad sintética y trazabilidad de ventas. Los controles de producción y la validación profesional siguen abiertos; CI aprobada no autoriza un lanzamiento comercial.

### Launch Readiness — controles adicionales

Ver [LAUNCH_READINESS.md](LAUNCH_READINESS.md) para evidencias técnicas, criterios de aceptación y puertas externas pendientes. No se activa contratación comercial ni se certifica preparación de producción.
