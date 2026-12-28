# MiniLoop — MVP de comercio comunitario

## Objetivo

Complementar Consorcios con una ruta directa para descubrir negocios registrados de la
misma zona y utilizar el flujo existente de catálogo, stock, pedidos y retiro.
Consorcios sigue siendo el primer producto comercial. Esta integración es una
demostración acotada, no un lanzamiento independiente de Comercio.

## Propuesta de valor

- Vecino: descubre negocios asociados a la zona, consulta catálogo y sigue sus pedidos
  desde su cuenta actual, sin registro adicional.
- Administrador: configura una sola zona activa, o deshabilita el directorio. No
  administra pedidos, pagos comerciales ni lista de clientes.
- Comerciante: aparece en el directorio por la zona que registró; mantiene catálogo,
  disponibilidad y recibe los pedidos como siempre. Ve actividad histórica de su
  negocio (pendientes/listos, entregados, clientes únicos atendidos e importe de
  pedidos entregados). El importe puede incluir delivery y no acredita cobro ni
  rentabilidad. No se atribuyen ventas a consorcios.

La coincidencia de zona es una clasificación configurada, no geolocalización,
distancia calculada, recomendación verificada ni garantía de calidad. El directorio
no revela nombres de miembros, unidades, direcciones residenciales, deudas o ranking.
Los compradores deciden si comparten los datos necesarios para un pedido normal.
No se crean cuentas ni catálogos adicionales.

## Validación de demostración

1. Usar una base de desarrollo y una suscripción de prueba vigente. Aplicar
   migración f73c19a02e45. No se asignan zonas a consorcios existentes automáticamente.
2. Comprobar que existan al menos dos zonas activas en el catálogo global (se reutiliza
   el catálogo previo de Delivery). Si no existen, configurar datos de prueba en la
   base de desarrollo antes de registrar comercios; no permitir a administradores
   de consorcio crear zonas globales libremente.
3. Registrar dos comercios ficticios en zonas distintas. En el primero publicar
   un producto con precio $125,50 y stock 3.
4. Con el administrador del consorcio, abrir Comercios de mi comunidad y elegir
   la zona del primer comercio. Debe aparecer solo ese comercio.
5. Con el miembro, abrir la misma sección; no debe poder cambiar zona. Abrir el
   catálogo, pedir dos unidades para retiro. El total es $251 y queda stock 1.
6. Con el dueño del comercio, verificar pedido pendiente, avanzar su estado según
   el flujo existente y comprobar el pedido en Mis pedidos del vecino.
7. Revisar resumen de actividad: se cuenta un cliente atendido solo cuando el
   pedido figura entregado. El importe no se registra como pago.
8. Pausar comercio y comprobar que el directorio muestra el estado. Intentar
   nuevo pedido: debe rechazarse. Probar también cancelar, exceso de stock,
   pedido desde otro negocio y acceso no autorizado al panel.
9. Cambiar zona del consorcio, desactivarla y verificar que no cambia ningún pedido.
10. Comprobar experiencia de escritorio y móvil. Ningún dato financiero del
    consorcio debe aparecer en el comercio.

## Límites y siguiente decisión

El MVP no incluye promociones vinculantes, comisiones, pagos integrados de comercio,
envíos garantizados, segmentación de personas ni cambios a Delivery. No usar con
clientes reales hasta completar requisitos aplicables, validar todos los flujos
críticos y revisar términos, tratamiento de datos, atención de reclamos,
responsabilidades, precios y facturación.

Se bloquean las nuevas ventas del mismo comercio y sus productos al crear pedidos.
Pendiente validar concurrencia integral de cancelaciones, cambios de stock,
idempotencia de nuevos pedidos, precios mostrados frente a precios de confirmación
y recuperación frente a fallos de red. El foco del piloto es retiro en el local.

## Hito C02-C03 — Operación cotidiana del comerciante

Se agrega un registro de ventas presenciales íntegramente cobradas, separado de
los pedidos online, las expensas y la facturación fiscal. El propietario del
comercio selecciona productos del catálogo, cantidades y medio de pago recibido.
El backend coteja precios, calcula importes a partir de los ítems validados,
bloquea stock y registra el detalle histórico en una transacción. El historial
filtra por día local de Buenos Aires y muestra montos por medio de pago. No hay
cobro electrónico ni integración fiscal; los pedidos entregados no son cobros.

El registro puede anularse solo el mismo día, con motivo y confirmación de que
fue un error o que el dinero y los productos ya fueron restituidos. Conserva el
historial y restaura existencias sin ejecutar reembolsos. Las correcciones
posteriores, pagos parciales, crédito, gastos de caja, cierres y conciliación
bancaria quedan pendientes, no se simulan ni se declaran completados.

Las mutaciones de productos ahora requieren autenticación y propiedad del
comercio; los cambios de stock se rechazan cuando la cantidad cambió desde que
se abrió la edición. Los pedidos online del frontend incluyen identificador de
operación y precio esperado por producto; el backend rechaza reutilización con
otros datos y precios desactualizados. Los clientes API antiguos que omiten el
identificador no tienen esa protección. Los reintentos de la interfaz conservan
el identificador mientras se mantenga abierta la pantalla; tras recargar o
cambiar de dispositivo, revisar el historial antes de repetir un cobro o pedido.

### Prueba de aceptación (datos ficticios)

1. Aplicar migración a84e26b13f57 en base de desarrollo. Registrar dos comercios
   y un producto de $25,50 con stock 5; usar datos ficticios.
2. Como dueño del primer comercio, ir a Registrar ventas presenciales, seleccionar
   dos unidades y confirmar recepción de $51 en efectivo. El stock queda en 3.
3. Ver resumen del día: una venta válida, total cobrado $51 y efectivo $51.
   Abrir historial y verificar detalle de producto, cantidad, precio y medio.
4. Cambiar el nombre o precio del producto: el detalle histórico no cambia.
5. Desde un vecino crear un pedido de retiro por las tres unidades restantes.
   Stock llega a 0; una venta o pedido adicional no debe registrarse.
6. Cancelar el pedido una sola vez: stock vuelve a 3. Crear otro y completar
   preparación, listo y entrega; ningún pedido online suma al cobro presencial.
7. Anular la venta del paso 2 (solo el día de la venta y si corresponde revertir
   su registro y existencias): el resumen baja $51, conserva la venta anulada y
   restaura dos unidades. Segundo intento de anulación debe fallar.
8. Como otro comerciante o vecino, intentar modificar productos o consultar
   ventas ajenas: debe rechazarse. El catálogo público sigue consultable.
9. Verificar la edición de stock antigua y el pedido con precio desactualizado:
   se rechazan, sin venta duplicada ni alteración del stock.
10. Probar pérdida de conexión, reintento de misma operación, navegación móvil
    y accesibilidad. No registrar dinero real.

Pendiente: revisión manual del navegador, CI PostgreSQL, revisión integral de
Delivery (incluido importe final), pagos online reales y gestión formal de caja.

## Hito C04-C05 — Resumen comercial y reposición

El propietario dispone de un resumen agregado (por defecto últimos siete días
locales, hasta 90 días inclusive). Los cobros presenciales válidos se muestran por
día y medio de pago, junto al ticket promedio, ventas anuladas y los diez
productos más vendidos por unidades. Se emplea el precio histórico de cada ítem,
aunque el nombre mostrado en el ranking es el nombre actual del catálogo.

Los pedidos online se agrupan por fecha de creación y estado actual: recibidos,
entregados, cancelados, clientes únicos atendidos e importe de entregados. No se
suman a los cobros presenciales. Los pendientes por atender abarcan todas las
fechas. No se exponen nombres de clientes ni datos de consorcios.

Las alertas reflejan inventario actual de productos activos, agotados o con saldo
positivo menor o igual al umbral elegido (por defecto cinco). Se muestran hasta
50 alertas, ordenadas por stock; se puede revisar el catálogo completo. No se
envían notificaciones automáticas ni se crea una configuración persistente.
El endpoint agregado exige propiedad del comercio y no permite caché privada
persistente. No requiere una nueva migración.

### Aceptación manual (datos ficticios)

1. Registrar ventas cobradas en efectivo y transferencia; anular una en el día.
   Verificar que las anuladas no se sumen, y que el ranking use precios de venta.
2. Consultar el período y comprobar totales, medios, promedio y días sin ventas.
3. Entregar un pedido online: su importe figura separado, sin elevar los cobros.
4. Agotar un producto, dejar otro con dos unidades y desactivar un tercero.
   Consultar umbral dos: deben aparecer los dos primeros, no el desactivado.
5. Cambiar el umbral a cero: deben quedar solo los agotados. Cambiar de período:
   el inventario y los pedidos pendientes actuales no deben variar por ese filtro.
6. Consultar otro comercio con acceso no autorizado y verificar el rechazo.
7. Revisar legibilidad, filtros y navegación en escritorio y móvil.

No incluye costos, margen, contabilidad, conciliación bancaria, exportación
fiscal ni gestión avanzada de inventario. No debe usarse como evidencia de
cobro electrónico ni de rentabilidad.

## Hito C06 — Beneficios del barrio

Cada propietario de comercio activo y con zona activa puede publicar una oferta
presencial a la vez, con título, condiciones y vigencia de hasta 90 días. Puede
editarla (reemplaza la anterior) o pausarla. La publicación se oculta al vencer,
pausarse o quedar inactivo el comercio o su zona; puede programarse con
anticipación. La fecha se calcula del lado servidor en Buenos Aires.

Los miembros con acceso vigente ven exclusivamente ofertas de comercios activos
de su zona comunitaria, mediante el directorio existente. El dueño no accede a
listas de residentes, expensas ni historial de quién leyó la promoción. Los
beneficios siguen visibles cuando solo se pausan pedidos online, porque se
canjean en el local. No se requiere identificación de residencia ni se afirma
que la oferta sea exclusiva de un consorcio.

No se aplican descuentos en pedidos ni en las ventas presenciales registradas
en MiniLoop; tampoco hay códigos de canje, conteos, verificación de condiciones,
historial de versiones ni notificaciones automáticas. Si se pacta un descuento
fuera de la app, no registrar un importe superior al dinero recibido. Antes de
ofrecer descuentos integrados, implementar importes descontados trazables y
validación de extremo a extremo. Por ahora los beneficios no monetarios en el
local son el caso más simple de demostración.

### Aceptación manual (datos ficticios)

1. Aplicar migración b95f37c24a68 sobre base de desarrollo.
2. El dueño de un negocio activo de la zona A publica un beneficio para hoy,
   por ejemplo un obsequio con una compra, con condiciones explícitas.
3. El vecino de la zona A lo ve en Beneficios del barrio y puede abrir el
   comercio. El de zona B no lo ve.
4. Programar una oferta futura, pausar y volver a publicar; verificar que solo
   aparezca durante la vigencia. Deshabilitar la zona o el comercio y verificar
   que desaparezca. Probar que un usuario ajeno no pueda editarla.
5. Comprobar que la publicación no altere los precios, stock, pedidos o cobros;
   revisar el recorrido y las condiciones en móvil y escritorio.
6. No usar ofertas de clientes reales hasta validar condiciones comerciales,
   atención de reclamos y política de lanzamiento.

## Hito C07 — Fidelidad por pedidos entregados

La oferta comunitaria puede seguir siendo general (requisito cero) o pedir entre
1 y 20 pedidos online ya entregados en ese comercio. El contador usa únicamente
el historial del usuario autenticado, no expensas, importe gastado, ventas
presenciales ni datos de otros vecinos. Entregado no equivale a pagado.

El vecino de la zona con acceso vigente ve su avance, y cuando cumple el
requisito puede solicitar un código opaco de uso único. Se genera una sola
credencial por usuario, comercio y versión de la publicación, aunque el vecino
pertenezca a varios consorcios de la zona. Reintentar devuelve el mismo código.
El código es al portador y debe compartirse solo con el comercio para canjearlo.

El dueño del comercio puede verificar el código y, tras confirmar el beneficio
presencial, marcarlo canjeado. La confirmación repetida se rechaza y se registra
la fecha del canje. No recibe identidad, datos del consorcio ni historial del
vecino. Las publicaciones, solicitudes y canjes se serializan mediante bloqueo
del comercio. No se genera pago, descuento automático ni movimiento de stock.

Una modificación de título, condiciones, fechas o requisito crea otra versión e
invalida los códigos anteriores; publicar los mismos datos o pausar y reactivar
no reinicia el uso único. Vencimiento, pausa, comercio o zona inactivos bloquean
el canje. La elegibilidad y pertenencia se verifican al emitir el código; una vez
emitido no se vuelve a solicitar datos del vecino al comerciante. Antes de
modificar una oferta vigente se debe considerar el compromiso con los vecinos.
No existe reversión de canjes, conciliación ni gestión fiscal en esta versión.

### Aceptación C07 (datos ficticios)

1. Aplicar migración c06a48d35b79. Las promociones previas conservan sus datos y
   quedan en modalidad general.
2. Publicar un obsequio por dos pedidos entregados. Con un pedido entregado,
   uno cancelado y un pendiente, el vecino ve 1/2 y no obtiene código.
3. Entregar el segundo pedido; solicitar el código desde el directorio.
   Reintentar o solicitarlo desde otro consorcio de la misma zona devuelve el mismo.
4. En el comercio, validar el código y confirmar el canje; un segundo intento de
   confirmación debe rechazarse aun si se produce simultáneamente.
5. Verificar que otro comerciante y un usuario no elegible no puedan canjear.
   El administrador solo ve su propio progreso, no el de los vecinos.
6. Editar la promoción y comprobar que el código de la versión anterior deje de
   servir. Pausar o dejar vencer una publicación y comprobar el rechazo.
7. Revisar flujos móviles, pérdida de red y estados del código; ante respuesta
   incierta de confirmación verificar el código antes de entregar otro beneficio.
8. Verificar que precios, stock, pedidos, expensas y saldos no cambien por el canje.

## Hito C08A — Experiencia del cliente y cotización Delivery

El catálogo agregado permite buscar productos por nombre, comercio, categoría
comercial o zona, ordenar por precio o nombre, y recorrer páginas de 24 resultados.
El directorio de consorcio limita estrictamente la consulta a su zona configurada
y exige membresía y suscripción vigente. El catálogo general permite filtrar por
zona sin geolocalizar al usuario. Solo muestra productos activos con stock positivo,
de comercios activos que reciben pedidos y de zonas activas. No divulga
cantidades de stock, propietarios ni datos de consorcios. Los resultados no
son recomendaciones de calidad ni distancia: son inventario declarado por el
comercio. El precio y el stock real se revalidan al confirmar.

Desde un resultado se abre el comercio con el producto buscado. Se mantiene un
carrito por comercio y se evita añadir productos de un negocio pausado. No hay
carrito multicomercio ni fotografías reales de productos en esta fase.

Antes de confirmar un pedido Delivery, la interfaz consulta la disponibilidad
actual y el costo de envío configurado, mostrando el subtotal y total con envío.
La misma constante tarifaria se utiliza para el cálculo de pedido y registro de
entrega. El backend verifica costo esperado, comercio, zona activa y disponibilidad.
Los clientes API antiguos que omitan el costo esperado conservan compatibilidad
pero no tienen la protección frente al cambio de tarifa. La cotización no reserva
un repartidor ni confirma alcance geográfico del domicilio; no usa distancia
ni ETA. La tarifa y participación del repartidor existentes no se modifican.

El detalle del pedido incluye estado de entrega y costo registrado para el cliente
autorizado. La consulta individual de entregas ahora exige que sea el cliente,
dueño del comercio o repartidor asignado; la lista de entregas disponibles no
expone domicilios particulares. Cuando vence la ventana ya existente de diez
minutos sin asignación, se deriva el estado SIN_REPARTIDOR aun si ningún repartidor
consulta la lista. El cliente puede convertir a retiro (descontando el envío) o
cancelar (restaurando stock con bloqueos de pedido, entrega y productos).
Una segunda resolución no aplica cambios. La cancelación normal y publicación
bloquean la entrega y el vencimiento desde la lista no sobrescribe una aceptación
concurrente. No se procesa dinero ni reembolsos.

### Aceptación C08A (datos ficticios)

1. Crear productos similares en dos negocios y zonas distintas, incluyendo algunos
   agotados, inactivos o con pedidos pausados. Comprobar búsqueda, filtros,
   ordenamiento y paginación; verificar que el directorio vecinal no mezcle zonas.
2. Abrir un producto desde el catálogo, revisar precio, cantidades y carrito;
   confirmar retiro y comprobar detalle e historial.
3. Activar un repartidor de prueba de la zona. Consultar el costo de envío, ver
   subtotal/total y confirmar un pedido. Verificar que el costo del pedido y
   entrega coincidan. Simular precio de envío obsoleto o falta de repartidores:
   la operación debe rechazarse sin descontar stock.
4. Preparar un pedido y esperar o simular vencimiento de publicación. El cliente
   ve el estado al actualizar, elige retiro o cancela. Reintentar la decisión:
   no se duplica el descuento de envío ni se restaura dos veces el stock.
5. Intentar consultar una entrega ajena; debe rechazarse. Solo las partes
   autorizadas deben ver información necesaria para su operación.
6. Probar el recorrido de un repartidor desde aceptación hasta códigos y entrega,
   devoluciones, incidencias, ganancias, cancelaciones y recuperación ante
   pérdida de conexión; revisar las transiciones concurrentes en PostgreSQL.
7. Probar escritorio y móvil con datos ficticios; no habilitar pedidos ni cobros
   reales hasta completar los requisitos de lanzamiento.

## Hito C08B — Catálogo de productos y gestión visual

Cada producto admite categoría propia, presentación, descripción y una foto
opcional aportada por el comercio. Los productos existentes conservan sus datos;
la búsqueda comunitaria incorpora estos campos y filtro por categoría de producto.
Las fichas presentan precios y disponibilidad; el cliente no recibe cantidades de
stock en el catálogo agregado. El administrador comercial conserva la edición de
nombre, precio, stock y desactivación, con control de stock esperado.

La carga de fotos es exclusiva del propietario del comercio; acepta JPG, PNG o
WebP estáticos, hasta 5 MB y 16 megapíxeles. Se optimizan a WebP de hasta 720 px
por lado y se eliminan metadatos. La foto se guarda separada del listado de
productos, con URL versionada y carga diferida; solo se sirve para comercio y
producto activos. La foto es pública: no incluir datos privados ni personas.
Si falta, se muestra un marcador neutro, no una ilustración engañosa. No se
certifica la calidad, origen ni autenticidad de los productos por tener foto.

### Aceptación C08B (datos ficticios)

1. Crear una ficha con nombre, precio, stock, categoría, presentación y descripción.
   Cargar foto real de prueba, reemplazarla y quitarla. Probar tipo inválido,
   dimensiones y tamaño excesivo y un intento de carga de otro usuario.
2. Revisar catálogo general, comunitario y página de comercio: nombres, precios,
   filtros, descripciones completas en la ficha del comercio, foto y marcador si falta.
3. Editar descripción y foto; comprobar que no se altere el stock o pedidos. Probar
   edición concurrente de stock y desactivación de producto. La foto inactiva deja
   de servirse (puede permanecer hasta 60 segundos en cachés de clientes).
4. Probar en navegador real de escritorio y móvil: carga, errores, filtros y carrito.
   Asegurar que el tamaño de las imágenes no desborde la pantalla o el almacenamiento.

Pendientes: prueba visual en navegador real, CI, cuota/retención y moderación de
fotos, cobertura de destino, reglas de asignación, disponibilidad real, tarifas
sostenibles y validación completa del ciclo Delivery. Antes del lanzamiento,
verificar restauración de base de datos incluyendo fotos.

### Siguiente alcance propuesto

- C08C: facilitar compras repetidas a partir del historial y favoritos, con
  validación de precio, stock y comercio en cada compra, sin pagos automáticos.
- C09: piloto de Delivery en una zona, con destinos admitidos, asignación y
  recorrido del repartidor, entrega, incidentes, cancelaciones y soporte.
- Entorno de demostración online con datos ficticios y aprobación previa. Medir
  primeras compras, repetición, pedidos entregados, incidencias y disposición
  de los comercios y consorcios a pagar. No anunciar producción antes de cumplir
  las condiciones de lanzamiento.

## Hito C08C — Compras recurrentes y seguimiento al cliente

El catálogo general y comunitario incorpora Explorar y Mis favoritos. Los
favoritos se guardan en PostgreSQL por cuenta, con clave compuesta usuario/producto,
operaciones idempotentes y máximo 200 por usuario. El catálogo sigue respetando
zona, membresía y suscripción, y no divulga cantidades de stock ni favoritos de
otras cuentas. Un favorito activo sin stock o con pedidos pausados permanece
visible, indicado como no disponible; los productos, comercios y zonas inactivos
se ocultan y el usuario puede limpiar esos favoritos desde el catálogo general.
No se publican preferencias a comercios ni a otros usuarios.

Desde un pedido entregado, el cliente puede abrir el catálogo del mismo comercio
y revisar una propuesta de recompra. La pantalla consulta el pedido autenticado
y el catálogo actual, compara precio y cantidad, informa faltantes y limita las
cantidades al stock consultado (sin reservarlo). Se requiere acción expresa para
cargar los disponibles al carrito y otra acción para confirmar el pedido; no se
copian domicilios, forma de entrega ni pagos. Los precios y las cantidades se
revalidan en el backend de creación existente; el identificador de operación
protege los reintentos. No hay suscripciones de compras ni cargos automáticos.

El seguimiento Delivery del cliente muestra etapas derivadas de los estados
reales registrados por el servidor, pausa actualizaciones con la pestaña oculta
y consulta cada 15 s al estar visible mientras el pedido sigue abierto. En caso
de error se muestra la última consulta y no se simula información nueva. Los
estados de incidencia y devolución se muestran sin dibujar progreso normal.
No se ofrecen ubicación GPS, distancia ni ETA, ni se confirma cobertura real.
El alcance completo de C09 sigue pendiente.

### Aceptación C08C (datos ficticios)

1. Guardar y quitar favoritos en catálogo general y comunitario; cambiar de
   sesión y confirmar aislamiento por cuenta. Intentar exceder 200 favoritos.
2. Agotar, pausar y desactivar un producto guardado: se mantiene como no disponible
   si sigue activo, se oculta si está inactivo, y la limpieza solo afecta al usuario.
3. Repetir una compra entregada con cambios de precio, stock y disponibilidad.
   Revisar cantidades propuestas; verificar que cargar al carrito no cree pedido,
   que el cliente confirme una nueva modalidad y que no se duplique un reintento.
4. Revisar seguimiento en móvil y escritorio. Hacer avanzar una entrega ficticia,
   ocultar/reabrir la pestaña, simular una desconexión, cancelación y devolución.
   La vista debe distinguir estados normales e incidencias sin prometer horarios.
5. Validar el recorrido completo cliente/comercio/repartidor en C09, incluyendo
   destino dentro/fuera de cobertura, pagos y cancelaciones, asignación,
   códigos, incidencias, devoluciones y ganancias. No habilitar producción real.

## Hito C09A — Operación Delivery confiable

La cotización y la creación de pedidos buscan repartidores activos y disponibles
que pertenezcan a la zona, que tengan cuenta activa y que no sean el comprador,
propietario del comercio ni tengan una entrega activa. La oferta del repartidor
excluye pedidos propios y de negocios propios. Se bloquea el perfil del repartidor
al aceptar y al cambiar su jornada; no puede aceptar una segunda entrega ni apagar
la jornada durante una entrega. Se incluyen pruebas concurrentes para PostgreSQL.

El checkout muestra la zona del comercio y exige confirmación de destino al usuario
web. El backend rechaza una zona declarada distinta de la cotizada y la incluye
en la huella de reintento. Los clientes API antiguos que omitan `zona_destino_id`
mantienen compatibilidad. Esto no verifica la dirección física, calles, distancias
ni GPS; la cobertura real necesita validación operativa antes de un piloto real.

Las ofertas incluyen nombre y dirección comercial de retiro, sin revelar el
domicilio del cliente. La entrega asignada muestra origen y destino necesarios
para el repartidor; el listado se consulta cada 20 s con la pantalla visible,
con indicación de error y actualización manual. Los endpoints de códigos,
trabajos y ganancias requieren sesión y envían `Cache-Control: private, no-store`.
La tarifa y las ganancias previstas son las reglas comerciales existentes;
no hay una liquidación de dinero real en este hito.

Se bloquean las transiciones de viaje, llegada y devolución para no sobrescribir
estados concurrentes. Una reasignación invalida los códigos de la anterior y
reinicia sus plazos/contador de extensión. La recuperación de stock tras devolución
normal o resuelta administrativamente bloquea los productos en orden estable,
verifica límites y no duplica stock al repetir una operación.

### Validación y aceptación

- Prueba del ciclo API con tres roles: cotización, rechazo de zona distinta,
  preparación, oferta privada, asignación, códigos, retiro, viaje, entrega final,
  una sola ganancia registrada y stock consistente.
- Prueba de reasignación y renovación de códigos/plazos; devolución por ausencia
  del cliente, inspección y recuperación de stock exactamente una vez.
- Carrera entre aceptación de dos trabajos y cierre de jornada incluida para
  PostgreSQL; requiere CI o base de integración para ejecutarla.
- Pendiente prueba en dispositivos reales de tres sesiones y verificación física
  de cobertura, horarios, capacidad, tarifas, costos, soporte e incidentes. El
  despliegue online de demostración y el lanzamiento siguen sujetos a revisión.

## C10 — Confianza de compra y análisis comercial

- Cada pedido entregado admite una valoración de 1 a 5 por su comprador.
  Puede editarla o retirarla; no se permiten pedidos ajenos, cancelados, pendientes
  ni compras en un comercio propio. No se modifica el pedido ni el stock.
- El comercio muestra el promedio de los promedios de cada comprador distinto,
  con un decimal. No se publica ni el promedio ni el número de compradores hasta
  alcanzar tres compradores distintos. No hay comentarios, nombres ni listados
  individuales. El umbral reduce exposición, pero no garantiza anonimato matemático.
- El propietario del comercio puede consultar el agregado y, para el período
  seleccionado, los compradores recurrentes (al menos dos pedidos entregados
  creados en ese período) y los productos más pedidos online por cantidad.
  El subtotal de productos excluye el envío; estos datos no son un registro de
  cobros ni se suman como efectivo a las ventas presenciales.
- Migración nueva: f39d81a2b602. Prueba de migración en SQLite y caso previsto
  para PostgreSQL. La reversión destructiva se bloquea si hay valoraciones.
- Aceptación: tres compradores independientes completan pedidos ficticios,
  puntúan 5, 3 y 4; se muestra 4,0. Un comprador repite y cambia su nota:
  cada comprador conserva el mismo peso. Retirar todas las valoraciones de uno
  vuelve a ocultar el agregado. Verificar restricciones, edición y errores
  en teléfono y escritorio, así como el resumen privado del comercio.
- MVP deliberadamente sin reseñas de texto, recompensas por calificar, ranking
  público ni recomendaciones automáticas. Ver docs/PILOTO_FICTICIO.md.

## C13 — Zonas comerciales manuales

El superadministrador de MiniLoop puede crear y consultar zonas desde
Administración > Gestionar zonas comerciales. La primera zona debe representar
un área de operación real acordada (por ejemplo, un barrio o sector).
No se necesitan GPS, coordenadas ni servicios de mapas. El catálogo público
de zonas activas se reutiliza para registrar comercios, configurar consorcios
y activar repartidores. No se crearán zonas reales por migración ni se asignarán
automáticamente a registros históricos. Se rechazan nombres vacíos, demasiado
largos y duplicados; PostgreSQL serializa la creación de zonas.

El comprador sigue confirmando la cobertura y proporciona su dirección para
delivery, sin garantía automática de distancia. Los administradores de
consorcio y comerciantes solo eligen zonas existentes. Por ahora no hay
eliminación, renombrado ni desactivación desde esta pantalla: es una decisión
preventiva para no afectar pedidos existentes. Una zona no activa sigue
apareciendo en la lista privada, pero no en la selección pública.

## C24 UI — continuidad del Mercado y el negocio

- La ficha pública y el panel privado comparten la identidad azul de Mercado;
  el acceso a Mis pedidos conserva el color naranja de su destino. El acceso
  «Mis negocios» devuelve a la pestaña de administración, y «Ver tienda» abre
  la ficha pública con vuelta al negocio. Las imágenes 3D propias se conservan.
- El panel usa la lista autorizada de comercios del propietario para abrir
  la gestión. Los indicadores vienen del resumen comercial existente; un error
  de consulta no se presenta como cero, ni un fallo al pausar elimina la pantalla.
  Pedidos abiertos incluye pendientes, preparando y listos; el listado y el
  panel utilizan el mismo agregado del backend.
- Se priorizan catálogo, pedidos, ventas, beneficios y resumen. No se crean
  acciones ficticias para edición de información no implementada. El catálogo
  vacío muestra una salida útil y no abre un carrito sin productos; las
  valoraciones siguen verificadas y se ubican después de la compra.
- Sin cambios en API, tarifas, transacciones, permisos de servidor ni migración.
  Pendiente aceptación visual en iOS/Android: anchos 320–430 px, nombres largos,
  accesos sin superposición, compra normal y recompra, pausa/reactivación, error
  de resumen, estados vacíos y barra de carrito con Actividad. Usar datos ficticios.

### Continuidad operativa — bandeja de pedidos e inventario

- Pedidos en curso (pendientes, preparando y listos) se distinguen del historial;
  búsquedas por número exacto o comprador, conteos por estado y orden cronológico.
  No se muestra un cero cuando falla el listado. Actualizar permite recuperar
  el estado sin recargar toda la aplicación.
- El listado y el detalle comparten las reglas de acción. Delivery nunca ofrece
  entrega manual; marcar listo exige llegada confirmada en el detalle. Retiro
  en local pide confirmación explícita para completar. El backend sigue siendo
  autoridad de transiciones y códigos.
- Las alertas de inventario del panel llevan al catálogo filtrado. Productos
  activos agotados (0) y stock bajo (1–5) coinciden con el umbral predeterminado
  del resumen comercial; inactivos no cuentan. El catálogo diferencia fallo de
  carga y vacío real y permite refrescar sin borrar el formulario abierto.
- Sin modificaciones a la lógica financiera, permisos, API del backend ni datos.
  Aceptación visual pendiente en móvil y piloto con pedidos ficticios de retiro
  y delivery; verificar filtros, estados, errores y actualización tras cambios.

### Continuidad visual — ventas, beneficios y resumen

- Las tres pantallas privadas usan los mismos encabezados, botones azules,
  tarjetas, estados y formularios que el panel del negocio. En estas rutas
  Actividad se ubica en una franja superior en flujo normal (no bloquea los
  campos ni el botón de confirmar); se mantiene el centro, contador, sonido y
  las notificaciones existentes.
- Ventas presenciales: nueva venta e historial separados, selección visible,
  estado de stock, salida útil al catálogo vacío, fecha de historial explícita,
  bloqueo de cantidades que ya no están disponibles tras refrescar y
  confirmación/reintento con el identificador original. No se alteran montos,
  transacciones ni reglas de anulación del servidor. El registro no ejecuta
  cobros ni devoluciones electrónicas.
- Beneficios: vista previa del borrador, estado de publicación diferenciado,
  reintento de consulta y validación de vigencia. Se preserva el canje de uso
  único y su confirmación; la vista previa nunca publica automáticamente.
- Resumen: hoy, últimos siete días, mes actual o período personalizado (máximo
  90 días, no futuro). Cobros, pedidos e inventario antes de valoración
  histórica; no se presenta facturación o ganancia calculada sin datos.
- Sin cambios de backend, migraciones o datos de producción. Pruebas locales
  de fechas en Argentina y límites de período. Pendiente aceptación visual
  en iOS/Android y ensayo de venta, anulación y canje con datos ficticios.

### Catálogo visual y publicación de fotos

- El alta y la edición presentan el selector de imagen antes de los datos del
  producto, con vista previa y una acción de guardado. Si el producto ya fue
  guardado y falla la foto, se conserva el archivo y se reintenta únicamente
  la subida, sin crear otro producto. La foto sigue siendo opcional; se
  identifica explícitamente qué productos no tienen una imagen.
- Selección local desde cámara/galería según el navegador: hasta 25 MB de
  origen, con reducción cuando es necesaria al límite existente de 5 MB;
  JPG, PNG y WebP, y HEIC/HEIF únicamente cuando el navegador puede decodificar
  la imagen (si no, se pide exportar a JPG). El servidor conserva la validación,
  optimización, permisos y almacenamiento en PostgreSQL existentes.
- Mercado agrupa por ID de comercio dentro de cada página de resultados; los
  órdenes de precio conservan el listado plano para comparar productos de
  negocios diferentes. Cada comercio tiene un acceso a su tienda; seleccionar
  un producto enfoca su ficha exacta, sin agregarlo automáticamente al carrito.
- Actividad ya no flota sobre el formulario privado del catálogo. No se
  modifican datos, reglas de stock, compras, pagos, API ni migraciones.
- Pendiente aceptación real en iPhone/Android con fotos de cámara y galería,
  selección cancelada, archivo incompatible, fallo de red y reintento de foto,
  reemplazo/eliminación, y comprobación del catálogo desde otra cuenta.

### Identidad del negocio y precio de venta

- El editor acepta pesos argentinos sin separadores (2500), con miles
  (2.500) y con centavos (2.500,50). Los importes se normalizan a una
  cadena decimal de dos posiciones antes del envío; se muestra la vista
  previa y el importe confirmado por el servidor. No se reescriben precios
  históricos ni se infiere el valor correcto de un precio ya publicado.
- El catálogo vuelve a consultar precios cuando se retoma la pestaña y ofrece
  actualizar manualmente. La ficha del comercio solicita precios sin caché.
  Una tarjeta única ocupa el ancho disponible, con imagen proporcional y
  controles azules.
- Cada comercio tiene un perfil 3D de marca por defecto y puede cargar,
  reemplazar o quitar su foto pública desde Mi negocio. Se reutiliza el
  optimizador de fotos de producto, guardando bytes diferidos y versión
  pública en PostgreSQL. Solo los propietarios pueden modificarla; el
  directorio y catálogo reciben la versión, nunca los bytes de la foto.
- Migración aditiva a271a836bd94: las filas existentes conservan sus datos;
  el perfil por defecto no requiere carga de imagen. Requiere actualizar
  backend y esquema en Render antes de verificar la función en producción.
- Pendiente prueba visual y de cámara/galería en iOS/Android, y confirmación
  del precio de cada producto de prueba desde una cuenta compradora.

### Separación visual de tiendas y acciones del catálogo

- Separación por comercio con cabecera propia, foto, categoría, zona y acceso
  centrado a la tienda. El orden por precio conserva una comparación plana
  e identifica a cada vendedor con su foto y un enlace a la tienda.
- Cada producto usa una fila de acciones independiente: enlace centrado y
  favorito cuadrado con icono centrado, área táctil mínima de 44 px y estado
  seleccionado visible. En contenedores estrechos se prioriza una ficha por
  fila para mantener precios y acciones legibles.
- Verificado en Chromium con respuestas ficticias a 320, 375, 390, 540,
  768 y 1280 px: sin desbordamiento horizontal, centrado y altura de acciones,
  separación de dos tiendas, favoritos y orden global por precio.
- Pruebas de backend existentes ejecutadas en base aislada: compra y
  visibilidad por roles, precio confirmado/reintento idempotente y flujo
  integral de entrega con códigos y descuento de stock. No se realizó una
  compra real ni se modificaron datos de producción; pendiente ensayo manual
  del flujo completo en el dispositivo del fundador.

### Pulido de compra y gestión de pedidos
- Carrito con imágenes del catálogo, cantidades, precios en ARS, selección de retiro/envío y desglose previo a confirmar; se conserva la clave de idempotencia y la validación de stock/cotización.
- Confirmación con acceso directo al pedido; detalle de compra y gestión comparten un recibo con los importes registrados (no es facturación fiscal).
- Seguimiento de retiro y delivery basado en estados del servidor, con refresco periódico mientras el pedido está abierto y la pantalla visible. No representa incidencias como progreso normal.
- Bandeja comercial compacta con filtros, feedback de transiciones y acciones existentes; Actividad queda en el encabezado en estas rutas para no tapar los controles.
- Sin cambios en el contrato de la API, permisos, pagos o migraciones. Verificar en el piloto móvil los flujos de retiro, entrega y contingencia antes de operar con clientes reales.

### Ajustes de legibilidad del historial y seguimiento
- En el piloto móvil se detectaron colores heredados del tema claro sobre superficies oscuras. El historial usa textos claros, estados contrastados y metadatos adaptables; la cancelación tiene un encabezado legible y una acción visualmente secundaria.
- La última actualización se muestra en un indicador compacto con hora de la última consulta exitosa y estado de actualización automática, consulta, interrupción o seguimiento finalizado. Se conserva el intervalo existente de 15 segundos, sin mostrar esa explicación técnica en el historial.
- Sin cambios a las transiciones de pedidos, validaciones o datos de producción. Pendiente comprobar la apariencia en el dispositivo del fundador después del despliegue.

## C28 — Vinculación del barrio durante el alta

- El formulario de alta consulta las zonas activas existentes y exige una
  elección explícita: barrio real o continuar sin vínculo comercial si no está
  disponible o se prefiere no vincular. No se deduce el barrio de la dirección.
- El POST de consorcios admite `zona_id` opcional para conservar compatibilidad
  con clientes anteriores. Si se informa un ID, el servidor comprueba que la
  zona exista y esté activa; el alta del consorcio, vínculo administrativo,
  suscripción pendiente y relación de zona se confirman en una única transacción.
- No cambia el estado pendiente de pago ni habilita cobros o acceso comercial.
  La cobertura del Super Admin cuenta consorcios activos; los pendientes con
  zona guardada se pueden consultar en el directorio filtrado por barrio.
- Se conserva la configuración voluntaria posterior por el administrador y no
  se modifican registros históricos. No hay geocodificación ni verificación de
  la dirección física.
- Compras comunitarias separa productos y comercios, compacta la ubicación
  confirmada, conserva favoritos, promociones y búsqueda, muestra foto o
  ilustración del negocio y sitúa Actividad en la navegación superior.
