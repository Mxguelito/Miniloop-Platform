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
