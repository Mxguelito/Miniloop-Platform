# AURALOVI — Aceptación del piloto ficticio

Objetivo: verificar el recorrido completo de Consorcios, Comercio y Delivery
antes de decidir cualquier exposición online. No es una autorización de producción.

## Preparación aislada

- Utilizar una máquina de desarrollo y una base PostgreSQL nueva o una copia
  exclusivamente ficticia y respaldada. No reutilizar una base de clientes.
- Si se utiliza Docker Compose, copiar .env.example a .env.demo en la raíz.
  Elegir un nombre de base exclusivo (miniloop_demo), credenciales aleatorias
  propias del entorno (contraseña alfanumérica para la URL de conexión)
  y una SECRET_KEY aleatoria fuerte. APP_ENV=development.
  No subir .env.demo ni compartir sus secretos.
- No configurar credenciales reales de pagos; no hacer transacciones reales.
  Cualquier prueba de simulación de pago requiere un entorno aislado explícito.
  Solo en este entorno, añadir las siguientes opciones a .env.demo:

  ```dotenv
  ENABLE_PAYMENT_SIMULATION=true
  ENABLE_LEGAL_REQUEST_PILOT=true
  ENABLE_CONTRACT_ACCEPTANCE_PILOT=true
  ```

  Compose las pasa al backend; si se omiten, permanecen desactivadas.
- Desde la raíz, con Docker instalado, ejecutar los comandos de preparación:

```powershell
docker compose --env-file .env.demo -p miniloop-demo up -d db
docker compose --env-file .env.demo -p miniloop-demo build backend frontend
docker compose --env-file .env.demo -p miniloop-demo run --rm backend python -m alembic upgrade head
docker compose --env-file .env.demo -p miniloop-demo run --rm backend python -m alembic current
```

Esperar la revisión f39d81a2b602 (head) para C10, o la revisión posterior
correspondiente al código en uso. Si falla la migración de una base vacía,
detenerse y registrar el error, no usar stamp para ocultarlo.

```powershell
docker compose --env-file .env.demo -p miniloop-demo up -d --wait
docker compose --env-file .env.demo -p miniloop-demo ps
```

Frontend: http://localhost:8080. Backend: http://localhost:8001/health
(solo confirma que el proceso responde).

Desde C11, http://localhost:8001/ready comprueba conexión y coincidencia de
las revisiones aplicadas con las del código. HTTP 200 indica que la base está
lista a nivel de revisiones; HTTP 503 indica que no lo está. No divulga errores
de conexión, credenciales ni revisiones. Compose espera ese estado para arrancar
el frontend. No ejecuta migraciones automáticamente. Si falla, revisar logs y
migraciones explícitamente; no saltar el control. No sustituye una prueba de
negocio, integridad de datos, seguridad o disponibilidad de pagos.
Los puertos de Compose están ligados a localhost. Si están ocupados, resolver
el conflicto antes de continuar. No abrir acceso público en esta fase.
Las instrucciones de Docker y la cadena completa desde una base vacía están
pendientes de verificación práctica; no se ejecutaron en el entorno de desarrollo
de C10/C11. En C11 se generó correctamente el SQL PostgreSQL de toda la
cadena y se agregó una prueba automatizada para ejecutarla en una base
descartable separada en CI; requiere un rol de pruebas con permiso CREATEDB.

## Prioridad: contratación ficticia de Consorcios

En http://localhost:8080, registrar una cuenta ficticia y entrar con ella.
Elegir un plan y crear un consorcio ficticio. Verificar que esté pendiente de
pago y no permita crear unidades. Abrir el contrato piloto, leer el documento,
aceptar expresamente la simulación y comprobar que se muestre el comprobante
persistido al recargar. La aceptación no significa una contratación comercial
ni activa la suscripción. Simular el pago por separado; no introducir una tarjeta
ni abrir un pago real. Verificar acceso, crear una primera unidad y comprobar
que una cuenta ajena no pueda acceder al consorcio. Repetir la simulación no
debe duplicar la activación. El historial de cobros debe seguir vacío.

La prueba de integración `test_piloto_consorcio_desde_registro_hasta_primera_unidad`
en `backend/tests/test_migracion_completa.py` cubre este recorrido de API con
FastAPI, autenticación JWT real y PostgreSQL migrado desde cero. Usa una base
descartable y prohíbe instanciar el cliente de pagos. Aparte, las pruebas
unitarias verifican los bloqueos del piloto. Esto no prueba la interfaz de
navegador, la entrega de facturas, compatibilidad jurídica ni pagos reales.
Registrar el SHA y resultado de CI antes de dar por aprobada la integración;
la revisión visual sigue siendo manual.

## Datos de demostración y recorrido

Crear únicamente cuentas y domicilios inventados, con contraseñas distintas por
rol. Usar tres sesiones de comprador, una de administración de consorcio, una de
comerciante y una de repartidor, y una segunda tienda/zona ficticia de control.
Activar el acceso de prueba al consorcio mediante el procedimiento de desarrollo
existente, sin comprar una suscripción real.

| Caso | Evidencia esperada |
|---|---|
| Consorcio | Expensa, vencimiento, saldo, recargo manual y pago anotado de prueba; el histórico de liquidación permanece consistente y no se muestra deuda ajena. |
| Comunidad | Miembro encuentra el directorio de su zona, no comercios fuera de ella en ese directorio; promoción y canje conforme a reglas del MVP. |
| Catálogo | Tienda con tres productos ficticios (pan, fruta, bebidas), fotos propias/de prueba, precios y existencias; búsqueda automática, categorías reales, filtros, favoritos y agotados correctos. |
| Pedido | Confirmar importes y cantidades antes de comprar; no duplicar pedido por reintento; controlar stock y separar el envío. |
| Delivery | Repartidor elegible, oferta sin domicilio del comprador, asignación exclusiva, validación de códigos, retiro y entrega. |
| Incidente | Ausencia/retorno según flujo permitido; recuperar stock una sola vez; revisar reasignación y códigos anteriores. |
| Confianza | Tres compradores entregados califican; el promedio y umbral son correctos; retirar una valoración. No se revelan identidades. |
| Comercio | Ventas presenciales separadas de pedidos online; resumen de productos más pedidos, recurrencia y períodos; comprobar acceso por roles. |
| Recompra | Proponer cantidades y precio actuales; el cliente decide confirmar el nuevo pedido. |
| Presentación | Revisar en móvil estrecho y escritorio, teclado, contraste, carga, vacío, errores, recuperación, importes y mensajes. |

Cada caso se registra como aprobado, fallido o pendiente, junto a versión, rol,
dispositivo y evidencia ficticia. No registrar códigos, contraseñas ni datos reales.

## Decisión posterior

Medir en la prueba: pedidos completados, cancelaciones/devoluciones, errores,
tiempo de completar compra, consultas de soporte y tareas que no pudieron
terminarse sin asistencia. No confundir volumen de pedidos con cobros ni rentabilidad.

Antes de exponer incluso una demo: validar la configuración, autenticación,
permisos, respaldos/restauración y acceso restringido para invitados; usar
infraestructura aislada y HTTPS. La apertura a clientes reales, pagos reales,
cobertura física, costos/tarifas, soporte, seguridad y requisitos legales/fiscales
dependen de validación posterior conforme a AGENTS.md y LAUNCH_CHECKLIST.md.

## Recorrido de actividad (C20)

Con las cuentas ficticias del piloto, comprobar:
1. Abrir Inicio en móvil estrecho y escritorio: logotipo, cuatro tarjetas
   alineadas, menú de cuenta y acceso a Actividad.
2. Abrir Actividad con y sin movimientos: el diálogo no tapa sus propios controles,
   se puede desplazar la lista, cambiar de vista y filtrar por cada módulo.
3. Crear un pedido de prueba desde otra sesión: el comercio recibe el aviso y
   acción pendiente; el cliente recibe cambios de estado propios. Activar sonido
   expresamente, probar aviso y venta, y comprobar que leer no resuelve el pedido.
4. Leer desde otro dispositivo y verificar sincronización; revisar historial
   anterior y la ausencia de datos de cuentas ajenas.
5. Abrir Preferencias, volver a la bandeja, cerrar con Escape o con el botón,
   y verificar foco y desplazamiento. Con carrito abierto, no perder su contenido.
6. Probar Web Push únicamente en un piloto autorizado con VAPID y worker
   configurados según NOTIFICACIONES.md. Comprobar permiso, recepción con app
   cerrada, desactivación y sesión cerrada. No dar el caso por aprobado por
   detectar un service worker sin recibir un mensaje real.

## Ensayo de compra con Delivery y confirmaciones

En el entorno ficticio aislado, usar tres cuentas distintas: cliente, dueño del
comercio y repartidor. Las cuentas del dueño y comprador no pueden aceptar su
propio envío. La zona del comercio y del repartidor debe coincidir y estar activa.

1. En Delivery, completar el perfil y comenzar la jornada del repartidor. Antes
   de iniciarla, verificar que la compra muestre envío no disponible si no hay
   otros repartidores elegibles.
2. Como cliente, agregar un producto con stock, elegir Delivery y actualizar el
   envío. Ingresar un destino ficticio de esa zona, confirmar la zona y revisar
   productos, tarifa, total y dirección en el diálogo propio de AURALOVI.
   Volver sin confirmar no crea el pedido; confirmar no cobra electrónicamente.
3. Como comercio, iniciar la preparación. Como repartidor, aceptar la oferta
   (el destino se revela únicamente tras asignación), indicar llegada y mostrar
   el código de llegada. El comercio debe ingresarlo antes de marcar como listo.
4. Con el pedido listo, el repartidor muestra el código de retiro. El comercio
   verifica el código y el repartidor inicia el camino e indica llegada al cliente.
5. El cliente obtiene su código final desde el seguimiento y lo comparte solamente
   al recibir el pedido. El repartidor lo valida y los tres roles revisan el estado
   entregado. No repetir el registro de stock o de ganancias.
6. Ensayar también un retiro en local: la acción Confirmar entrega abre un diálogo
   con número de pedido, permite volver sin cambios y solo avanza tras confirmar.
   Repetir en la bandeja y el detalle. Revisar Escape y foco con teclado.
7. Verificar las variantes sin repartidor, errores de conexión y reintento del
   mismo pedido, sin crear duplicados. No generar pedidos ni movimientos reales
   para este ensayo.
## Jornada del repartidor

Verificar en móvil que el estado, el importe previsto y los puntos de retiro y
destino sean legibles. La actualización de una entrega activa consulta el
servidor mientras la pantalla está visible, sin reiniciar el formulario.
El código de retiro solo se habilita con el pedido listo; después de cambiar
de etapa o asignación no se debe mostrar un código anterior. En el ensayo de
devolución comprobar que el estado EN_DEVOLUCION permita registrar llegada
al comercio; si queda pendiente de inspección o bloqueado, no mostrar progreso
normal de entrega. Los importes registrados no prueban una transferencia.

## C31 — Pulso AURALOVI (Delivery)

- Medidor visual de cuatro hitos confirmados por el servidor: llegada validada,
  retiro, llegada al destino y entrega final. La asignación y el tiempo en tránsito
  no completan etapas; devoluciones, cancelaciones, incidencias de verificación y
  estados desconocidos no muestran progreso ordinario.
- Insignias visuales personales por entregas remuneradas registradas: Chispa (1),
  Órbita (5), Constelación (20), Galaxia (50). No hay premios de dinero, rachas,
  objetivos de velocidad, penalizaciones, ranking ni estado nuevo en la base.
- Separar importe previsto de la entrega en curso del importe acumulado histórico
  registrado por el backend. Ante fallo de consulta conservar la última lectura
  identificada; no mostrar el importe previsto como cobrado, ni presentarlo como
  transferencia bancaria. No cambiar el mecanismo existente de bonos ni pagos.
- Ensayar el recorrido completo ficticio, incluyendo verificación final fallida,
  devolución, recarga, error de conexión, lectura móvil y reducción de movimiento.
  La UI no requiere tocar el teléfono para cargar el medidor.

## C32 — Vitrina personal de logros

- Acceso desde Mercado, Mis pedidos y Mi perfil; colección Compras en azul y
  Delivery en rosa, este último solo para cuentas con perfil repartidor.
- El GET autenticado /pedidos/mios/logros devuelve cuatro conteos agregados
  de pedidos ENTREGADO de la propia cuenta (compras, comercios distintos,
  retiros y delivery). Sin transferir pedidos ni importes, sin parámetro de
  usuario ni almacenamiento de insignias adicional; encabezado private, no-store.
- Las insignias se derivan del estado actual; una corrección de datos puede
  cambiar la colección. Primera compra, Encuentro local (retiro), Conexión
  Delivery (entrega a domicilio), Red local (dos comercios distintos). Reutiliza
  los niveles de Pulso de repartidor, sin premios económicos ni fechas límite.
- Probar aislamiento entre cuentas, entregados frente a cancelados/abiertos,
  duplicidad por comercio, ausencia de historial, error de cada módulo, recarga
  y navegación móvil. Sin cambios de pagos, promociones, puntos o liquidaciones.

## C33 — Pulso económico de la comunidad

- Vista de lectura en Mi consorcio (suscripción vigente) y en Resumen económico.
  Reutiliza la consulta autenticada existente, exclusivamente para miembros
  habilitados, con encabezado private, no-store y petición sin caché. La portada
  omite las consultas históricas; el resumen detallado conserva los seis meses.
- Saldo registrado acumulado = ingresos menos gastos registrados; no equivale a
  saldo bancario ni a fondos de AURALOVI. Comparación gráfica con escala común.
- Recaudación del período vigente: importe liquidado, recaudado y pendiente.
  Sin porcentaje cuando no existe importe liquidado; error no equivale a cero.
  No se modifican expensas, pagos, derechos de acceso ni reglas de reconocimiento.
- Vitrina comunitaria con insignias existentes de constancia de 3, 6 y 12 meses;
  estados obtenida/no obtenida derivados del servidor. Participación voluntaria
  y privacidad sin cambios. Probar saldo negativo, cero movimientos, recaudación
  parcial, sin liquidación, cambios de consorcio, suscripción y lectura móvil.

## C34 — Pulso de proyectos comunitarios

- Proyectos independientes de la contabilidad, con cuatro hitos confirmados por
  la administración: plan definido, trabajo iniciado, trabajo terminado, revisión
  y cierre. La barra representa hitos, no porcentaje físico ni certificación.
- Presupuesto estimado opcional; gastos vinculados a registros existentes del
  mismo consorcio, una sola asociación por gasto. No crea pagos ni altera montos,
  liquidaciones o saldos. Una desvinculación requiere motivo y preserva el gasto.
- Lectura exclusiva de miembros con acceso vigente; creación, cambios de etapa y
  vínculos exclusivos de administradores. Notas visibles a la comunidad; identidad
  actual del responsable solo para administración. Evitar datos personales.
- Corrección de etapa adyacente, cancelación y reapertura con motivo; control de
  versión para actualizaciones; historial y auditoría de operaciones.
- Paginación por cursor y agregación de gastos por página. Migración aditiva sin
  datos ficticios. Probar aislamiento, permisos, historial, gastos duplicados,
  presupuesto excedido, avance y correcciones, y recorrido móvil.

## C35 — Portada de Mi consorcio

- Navegación por áreas: inicio, comunidad, economía, gestión (administrador)
  y documentos. La vista se conserva mediante la URL y no cambia permisos.
- Inicio prioriza actividad pendiente, accesos de pagos, Pulso económico,
  proyectos y reconocimientos; conserva el acceso a documentos y ayuda aun
  sin suscripción vigente. Los demás módulos mantienen sus rutas existentes.
- Actividad integrada en la cabecera de Mi consorcio sin botón flotante sobre
  el contenido. Colores de área, foco visible y distinción textual de estados.
- Probar navegación directa, retroceso, cambio de rol, suscripción inactiva,
  nombres largos y anchos móviles. Sin cambios de datos, pagos o normativa.
