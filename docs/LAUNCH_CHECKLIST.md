# MiniLoop — Hoja de Ruta de Lanzamiento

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
