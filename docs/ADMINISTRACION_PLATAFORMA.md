# Centro de control de MiniLoop

El rol global SUPER_ADMIN es independiente de los roles de propietarios,
administradores de consorcios, comercios y repartidores. Solo una cuenta
activa con este rol puede consultar /admin y su resumen privado. El menú
de la cuenta muestra Centro de control si tiene ese permiso.

## Primera cuenta del dueño

No existe una contraseña predeterminada ni un alta pública de superadministradores.
Si ya existe una cuenta SUPER_ADMIN, usar esa cuenta. En caso contrario:

1. Registrar una cuenta personal dedicada mediante el registro normal.
2. Desde una terminal autorizada del backend, con el entorno virtual activo,
   verificar que DATABASE_URL apunta a la base autorizada y al entorno deseado.
   No publicar ni pegar credenciales en GitHub o chats. En Render, usar una
   terminal del servicio si el plan dispone de ella, o una terminal segura
   autorizada para la base correspondiente.
3. Desde backend/, ejecutar primero una simulación, sustituyendo los valores:

   ```bash
   python -m scripts.habilitar_primer_admin --email "TU_CORREO" --database "NOMBRE_DE_TU_BASE"
   ```

4. Solo si indica que la cuenta es apta y se quiere efectuar el cambio, ejecutar:

   ```bash
   python -m scripts.habilitar_primer_admin --email "TU_CORREO" --database "NOMBRE_DE_TU_BASE" --apply
   ```

5. Volver a iniciar sesión y acceder a Centro de control o /admin.

El comando no crea cuentas, no modifica contraseñas y rechaza cuentas inactivas,
bases con nombre distinto y altas de administradores adicionales. PostgreSQL
serializa ejecuciones concurrentes del comando. El nombre de base es una
protección complementaria, no identifica por sí solo el servidor correcto.
No se debe utilizar con una base real sin autorización. Usar una contraseña
única y robusta; la autenticación multifactor queda pendiente.

## Indicadores y alcance

- Usuarios, consorcios y comercios activos; pedidos del día y del mes.
- Incidencias, entregas sin asignar, pedidos abiertos, comercios sin zona activa
  y suscripciones próximas a vencer. Falta una bandeja detallada de entregas
  sin asignar y de comercios que requieren regularización de zona.
- Suscripciones vigentes y cobros de suscripción registrados, separados por
  moneda. No representan conciliación bancaria, ganancias ni fondos de expensas.
- Cobertura por zonas activas: comercios, consorcios vinculados y perfiles
  de repartidores activos (no disponibilidad GPS en tiempo real).
- Acceso a zonas, incidencias Delivery y estadísticas existentes.

Los cortes diarios y mensuales se calculan en horario de Buenos Aires.
No se agregaron permisos de edición financiera, gestión de usuarios ni un
endpoint público de promoción de roles. El resumen no expone datos personales.
No hay migración de esquema para este hito.

## C15 — directorios e inteligencia mensual

- Navegación común: usuarios, consorcios, comercios, pedidos, entregas,
  repartidores, suscripciones, cobros, zonas, incidencias y estadísticas.
- Directorios paginados (25 por página, límite servidor 100), búsqueda por
  identificador o texto y distribución por estado; pedidos, entregas y
  cobros permiten consultar un mes o todo el historial.
- Los indicadores de comercios sin zona, suscripciones por vencer y
  entregas pendientes sin asignar enlazan a los registros filtrados.
- Los directorios no exponen correos, hashes, códigos de entrega, URLs de
  checkout, domicilios, deuda individual, ni identificadores de pagos externos.
  Son de consulta, no modifican roles, cuentas, dinero ni estados.
- Estadísticas por mes calendario de Argentina: actividad diaria (días sin
  pedidos explícitos), distribución, ticket entregado, media, mediana,
  cuartiles, dispersión, boxplot, frecuencias, Pareto por unidades e importes,
  actividad delivery y cobros propios por moneda. Los datos de pedidos
  corresponden a cohortes por fecha de creación y estado actual; no a
  transacciones efectivamente abonadas en el período. Los cobros se agrupan
  por aprobación. Stock, estados de cuenta y vigencia son actuales.
- Los gráficos completos anteriores se conservan en detalles expandibles.
  No hay cálculo de utilidad, saldo disponible ni gastos de MiniLoop;
  requiere un registro contable propio conciliado. Fondos de consorcios y
  actividad de comercios no se suman a los ingresos propios.
- No se agrega migración, ni se toca ningún dato desplegado.

## C21 — operaciones e incidencias Delivery

- Bandeja paginada de casos abiertos e historial, búsqueda por número de
  entrega, contexto de pedido/comercio/zona/repartidor y enlace a directorios.
- La API calcula las acciones permitidas según el caso y el estado actual.
  Un bloqueo operativo vigente no puede cerrarse sin resolverlo. Regenerar
  un código revoca el anterior y restablece la etapa correspondiente sin
  confirmar artificialmente la entrega.
- Una devolución problemática admite recuperación de productos (restaura
  stock y conserva la regla de bono existente) o pérdida (no restaura stock).
  Ambas cancelan el pedido y liberan al repartidor. No ordenan reintegros.
- Motivo obligatorio y responsable/fecha persistidos. Casos históricos sin
  esos datos se mantienen como tales; si un bloqueo quedó cerrado por el
  flujo anterior, se puede crear un nuevo caso vinculado sin reescribirlo.
- Un reporte manual no puede simular un bloqueo del sistema; repetir un
  reporte abierto del mismo tipo y usuario conserva el caso original.
- Avisos privados a superadministradores activos (alta/cierre). La bandeja
  de pendientes sigue siendo independiente de marcar una notificación leída.
- Migración `c93f01a6b52d`: auditoría y disparador transaccional. Actualizar
  esquema y frontend/backend juntos en entorno de prueba: la API de
  resolución ahora exige motivo. No se ejecuta sobre datos reales aquí.
- Pendiente: reportar desde las interfaces del cliente y del comercio,
  comunicación de seguimiento y políticas de compensación/reintegro,
  reasignación excepcional y aceptación funcional móvil con datos ficticios.

## C22 — Atención comercial por pedido

- Compradores y propietarios de comercio pueden abrir un reclamo desde el
  detalle de un pedido, con retiro o Delivery. El reportante puede consultar
  únicamente sus propios reclamos mientras conserve acceso al pedido.
- Un caso pendiente por pedido, autor y rol; reintentar exactamente el mismo
  reclamo conserva su ID. La restricción parcial de base evita duplicados.
- La bandeja de soporte del superadministrador reúne nuevos, en revisión y
  resueltos, permite búsqueda por pedido y registra responsable/fecha y la
  respuesta visible solo al reportante. No existe chat abierto ni intercambio
  de datos personales entre cliente y comercio.
- El centro de control muestra la cantidad pendiente y Actividad conserva las
  tareas aun si ya se leyeron los avisos. Se notifican alta a administradores
  activos y cambios al reportante autorizado; los textos del reclamo no están
  en los avisos ni en Web Push. Se reutiliza la cola de notificaciones.
- Se distingue soporte comercial del bloqueo operativo de Delivery. Resolver
  no altera el stock, el pedido, los pagos, ni genera compensaciones o reintegros.
- Migración `f71a2c9e840b` crea los casos e índices; bloquea downgrade con datos.
  Validar en un piloto ficticio (comprador, comercio, administrador, cuenta ajena,
  retiro y delivery), junto con notificaciones reales y pantalla móvil.
- Pendiente: comunicación bidireccional o reapertura formal, adjuntos protegidos,
  plazos de atención y procedimiento autorizado de devoluciones financieras.

## C23 — Torre de control

- Herramienta de consulta para superadministradores con nueve señales de revisión:
  confirmación pendiente (10 min desde alta), preparación/listo con pedido
  antiguo (60 min desde alta, no desde cambio de estado), búsqueda sin repartidor
  agotada (10 min desde publicación o estado SIN_REPARTIDOR), llegada al comercio
  (15 min desde asignación o 30 con extensión), espera del cliente (10 min),
  reclamos abiertos de 24 h, incidencias abiertas, comercios sin zona activa y
  comercios que reciben pedidos sin productos vendibles.
- Los criterios son umbrales operativos iniciales, no SLA contractual ni medición
  de responsabilidad. Se excluyen estados cerrados, y no se interpreta una entrega
  aún no publicada como búsqueda agotada. Un pedido puede aparecer en varias
  categorías; no se suman como clientes o pedidos únicos.
- Bandeja paginada y filtro por zona, con links a registros exactos del directorio
  y casos de soporte/Delivery. Los reclamos usan la zona actual del comercio;
  las entregas conservan la propia. No expone direcciones, códigos ni textos
  privados. No modifica datos ni ejecuta cancelaciones.
- Cobertura: perfiles activos con disponibilidad declarada y cuenta activa,
  publicaciones en su ventana de búsqueda y búsquedas agotadas. No determina
  GPS, capacidad efectiva o elegibilidad del repartidor para un pedido concreto.
- Calidad: cohorte de pedidos creados en el mes local de Argentina, con estados
  actuales y pedidos distintos con algún reclamo registrado; motivos de reclamos
  creados en ese mes (pueden corresponder a pedidos anteriores). Indicadores
  descriptivos, no representan satisfacción, puntualidad prometida ni ganancias.
- Actualización manual y cada 30 s con la vista visible. No genera notificaciones
  por reloj ni reasigna automáticamente. Sin nueva migración. Validar visualmente
  y ajustar los umbrales con datos del piloto antes de comprometer tiempos.

## C24 — Consola administrativa organizada (28/12/2026)

- Seis áreas: Resumen, Clientes, Comercial, Operaciones, Atención y Legal
  y seguridad. Cada destino tiene un único grupo. El menú adapta sus columnas
  al ancho de pantalla y elimina el desplazamiento horizontal de las secciones.
- Resumen con indicadores y accesos contextuales, sin repetir el menú completo.
  Reclamos de compras y bloqueos de delivery siguen siendo expedientes distintos.
  Zonas, soporte y delivery comparten encabezado, navegación y diseño oscuro.
- Estados: verde (vigente/resuelto), ámbar (requiere atención), rojo
  (bloqueado/vencido), azul (en proceso), neutro (otros). Siempre con etiqueta.
  Actividad permanece accesible en una barra superior, no flotante.
- Directorios: búsqueda y filtro de estado combinables, limpieza y salto directo
  de página. Se mantienen 25 registros por consulta y autorización Super Admin
  existente. Prueba unitaria verifica la página 4000 para 100.000 registros.
- Capacidad objetivo, no certificada: medir con PostgreSQL aislado y 100.000
  consorcios ficticios, distribución realista de unidades y vínculos, búsquedas
  por ID/nombre, estados, primeras/últimas páginas y concurrencia; analizar
  EXPLAIN ANALYZE, índices, latencias p95, consumo RAM y errores. Evaluar
  paginación por cursor para grandes offsets y optimizar consultas según evidencia.
  La infraestructura gratuita no se declara suficiente para esa escala.
- Sin cambios de API, esquema, permisos, precios, contratos ni habilitación
  comercial. No se modifican los datos existentes.


## C25 — Identidad y jerarquía de información (28/12/2026)

- Directorios compactos por entidad, con nombre/ID, estado, métricas principales,
  detalle expandible y enlaces contextuales a auditoría. Perfiles de usuario
  múltiples y filtro en servidor: Super Admin, consorcio, comercio, delivery,
  sin vínculos. Se mantienen resultados paginados (25 por consulta).
- Identidad visual por dominio, separada de los estados: violeta plataforma,
  verde consorcios, azul comercios, rosa delivery, ámbar pedidos, turquesa
  finanzas, índigo legal y durazno atención. Etiquetas e iconos complementan colores.
- Auditoría global: nombre y rol global actuales del actor, si se encuentran,
  sin incorporar correo ni datos privados; no se presentan como identidad
  histórica. Identidad faltante conserva ID. La auditoría del consorcio no recibe
  los nuevos campos. Enlaces dirigidos al ID exacto del registro o actor.
- Índices de vínculos de usuarios y consorcios/comercios: migración aditiva
  d4a6b8c2e901. No habilita contratación comercial ni cambia permisos.
- Prueba sintética reproducible: `python -m scripts.benchmark_admin_directory`
  desde backend. SQLite en memoria, 1.000.000 de consorcios ficticios, sin
  carga concurrente ni vínculos representativos. Primera página 0,275 s,
  página 40.000 0,240 s, ID exacto 0,003 s, filtro pendiente 0,227 s en la
  ejecución local. No certifica capacidad de PostgreSQL/Render ni tráfico real.
  Se conserva paginación por offset; quedan pendientes pruebas de PostgreSQL
  con volumen relacional, concurrencia, p95 y presupuesto de infraestructura.
- Validación local: 555 pruebas backend aprobadas, 29 omitidas, 13 subpruebas
  aprobadas; 59 pruebas frontend y compilación de producción. SQL offline
  de migración revisado. Falta verificación visual móvil y despliegue.

## C26 — Experiencia de administración y fichas de consorcio (28/12/2026)

- Encabezado único de Superadministración con Actividad integrada, sin barra
  separada ni botón flotante sobre los datos. Se conserva el centro de actividad
  y sus funciones existentes; los demás paneles mantienen su navegación.
- Ficha de consorcio con identidad verde, estado independiente, unidades,
  vínculos, administradores vinculados e información del plan vigente cuando
  existe una única suscripción vigente, con enlace al registro exacto.
  Los nuevos datos se obtienen en consultas por lote limitadas a la página;
  no se cargan vínculos ni suscripciones de todo el directorio.
- Auditoría: categoría de operación, actor actual identificado, fecha e ID del
  evento, sin inferir roles históricos. El alcance del registro sigue visible.
- Operaciones: señales de atención, cobertura y calidad con jerarquía y colores
  semánticos; se mantiene la distinción entre disponibilidad declarada y GPS.
- No cambia el esquema, los permisos, los datos existentes ni la habilitación
  comercial. Se mantiene el desafío de validar escala real en PostgreSQL y
  concurrencia. La comprobación visual en dispositivos físicos queda pendiente.

## C27 — Cobertura por barrio y acceso al centro legal (28/12/2026)

- La cobertura comercial cuenta consorcios activos vinculados por su
  administrador a una zona activa. No se deduce el barrio por domicilio ni se
  modifica la selección voluntaria desde Superadministración.
- El resumen distingue los consorcios activos sin zona activa; incluye enlace
  al directorio filtrado. Las tarjetas de zona muestran perfiles activos por
  categoría y permiten consultar los consorcios vinculados. El directorio
  permite filtrar por zona exacta o ausencia de zona activa desde esos enlaces,
  y muestra el barrio seleccionado en cada ficha con consultas por página.
- La selección sigue en Mi consorcio > Comercios de mi comunidad > Guardar zona.
  No se altera el acceso, la contratación ni la configuración de datos reales.
- Se reemplaza el enlace legal aislado del inicio privado por una tarjeta
  accesible que conserva el aviso de documentación en revisión.
- Validación local: 555 pruebas backend aprobadas (29 omitidas, 13 subpruebas
  aprobadas); 60 pruebas frontend y compilación exitosa. Benchmark SQLite en
  memoria con 1.000.000 de consorcios y 500.000 vínculos ficticios: filtro exacto
  de zona 0,194 s; sin zona activa 0,301 s (25 filas por página). No certifica
  capacidad real de PostgreSQL, concurrencia ni infraestructura de Render.

## C29 — Inteligencia de negocio y MiniLoop Run (28/12/2026)

- Estadísticas: panel oscuro coherente con Superadministración, identidades
  por categoría, gráfico diario completo adaptable al ancho disponible y
  distinción de días analizados frente a días con pedidos. Detalle de
  frecuencias por fecha, incluido el filtro de días sin pedidos.
- Pareto por unidades o importes, participación individual y acumulada
  con referencia del 80%, primeras diez posiciones y listado completo
  paginado en el cliente. Se preservan importes, comercio y stock actual.
- Caja y bigotes, atípicos paginados, histograma y frecuencias agrupadas
  accesibles en la misma estética. Se mantiene el alcance descriptivo y
  la separación de fondos propios, ventas de terceros y expensas.
- MiniLoop Run: tres recorridos originales de dificultad creciente, avance
  automático, paquetes, barreras, salto táctil o teclado, pausa y reintento.
  No registra datos de juego ni se relaciona con pedidos o entregas reales.
- No cambia permisos, APIs, migraciones, pagos ni habilitación comercial.
  La paginación visual de Pareto no certifica escala del backend: todavía
  recibe el conjunto devuelto por la API; se requiere validar PostgreSQL y
  concurrencia para grandes volúmenes.
- Validación local: 67 pruebas frontend aprobadas, incluidas siete pruebas
  nuevas de indicadores y juego. Pendiente verificación visual en iPhone.
