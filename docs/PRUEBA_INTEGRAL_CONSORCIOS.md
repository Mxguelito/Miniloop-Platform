# Prueba integral de aceptación — MiniLoop Consorcios

Objetivo: recorrer la aplicación y registrar evidencia de funcionamiento de la
documentación, contratación, privacidad, permisos, operaciones y seguridad antes
del primer cliente. Usar solo entorno de pruebas aislado y datos ficticios.
No activar pagos, cobros de suscripción, clientes reales ni Delivery comercial.

## Preparación

- Registrar commit, Backend CI y Frontend CI, fecha, dispositivo y entorno.
- Usar un Super Admin de prueba, administrador A, propietario A y cuenta ajena B
  de otro consorcio; dos consorcios ficticios, dos unidades.
- Solo en entorno aislado: habilitar el piloto de aceptación según su guía.
  Verificar que producción conserva el bloqueo; no copiar credenciales ni datos
  personales a evidencias. Propuesta simulada: ARS 320.000 mensuales.
- Revisar escritorio y Safari móvil. Anotar capturas sin códigos, JWT, correos
  reales, direcciones reales o documentos personales.
- Marcar cada caso como aprobado, fallido o no ejecutado; no inferir resultados.

## Recorrido y criterios de aceptación

| ID | Rol / ubicación | Acción y resultado esperado |
|---|---|---|
| L01 | Visitante, /legal | Abrir Centro legal; secciones de condiciones, privacidad, Consorcios, seguridad y ayuda accesibles sin cuenta; textos identificados como en revisión, sin alegar cumplimiento definitivo. |
| L02 | Cualquier usuario, Mi perfil | Abrir Centro legal y privacidad; vuelve a la cuenta sin pérdida de acceso. |
| L03 | Administrador A, Consorcio > Documentación y servicio | Ver documentos, Mi suscripción y contrato, Historial de operaciones y Centro legal y privacidad. |
| L04 | Propietario A, hub del consorcio | Ver documentos comunitarios publicados y Centro legal; no acceder a contrato privado, administración ni auditoría administrativa. |
| L05 | Super Admin, Centro de control > Contratos / Propuesta comercial | Revisar texto y alcance del servicio, precio simulado, separación de expensas, titular pendiente de verificación y estado de revisión; enviar oferta a administrador ficticio A. |
| L06 | Administrador A, Mi suscripción y contrato | Leer exactamente la propuesta; aceptar voluntariamente; comprobar precio, versión, referencia, fecha y evidencia; verificar que no se genera cobro ni suscripción activa. |
| L07 | Administrador A / B / propietario | Repetir aceptación no produce otra evidencia; modificar huella o suplantar destinatario se rechaza; B y propietario A no pueden leer la propuesta de A. |
| L08 | Super Admin y administrador A | Enviar ofertas ficticias adicionales y verificar estados rechazado y retirado; no sobrescribir una aceptación anterior. |
| P01 | Visitante, Centro legal > Ayuda | Consultar canales, condiciones de tratamiento y ruta de derechos; comprobar que el piloto no acepta datos reales y que producción no simula recepción de solicitudes. |
| P02 | Super Admin, Solicitudes legales | Gestionar solicitud sintética, revisar estado e historial; administrador de consorcio/propietario no ve solicitudes de terceros ni datos globales. |
| P03 | Administrador A y B | Probar navegación y petición API directa a documentos, archivos y registros del otro consorcio; acceso denegado. |
| P04 | Propietario A y B | Revisar sus expensas, comprobantes y documentos autorizados; no exponer información privada de otra unidad ni compras personales. |
| O01 | Administrador A | Con suscripción ficticia habilitada por el mecanismo de prueba, preparar liquidación, expensa, vencimiento, comprobante y aprobación; verificar importes, estados y documento descargable. |
| O02 | Administrador A | Publicar documento ficticio y registrar un pago ficticio; confirmar historial con fecha, actor, acción, objeto y consorcio. |
| O03 | Super Admin, Seguridad y auditoría (/admin/auditoria) | Ver accesos confirmados, revocación y operaciones; filtrar por actor y consorcio, navegar páginas. |
| O04 | Administrador A, Historial de operaciones | Ver exclusivamente operaciones de A; aunque venza suscripción conserva lectura. B y propietario A no pueden consultar historial A. |
| S01 | Cuenta de prueba, login | Credenciales erróneas rechazadas; señal genérica en log del servidor, sin datos de entrada. No confundir con alerta automática ni bitácora persistente. |
| S02 | Misma cuenta, dos navegadores | Mi perfil > Seguridad de tu cuenta > Cerrar todas mis sesiones. Cancelar primero no cambia nada; confirmar invalida ambas sesiones para solicitudes nuevas. Volver a iniciar sesión y verificar que otra cuenta no se afecta. |
| S03 | Super Admin ficticio | Si política MFA está habilitada en el entorno de prueba, verificar ausencia/código incorrecto, código válido y rechazo de reutilización. No activar MFA real ni compartir semilla. |
| S04 | CI | Verificar migraciones y restauración en base descartable, sin apuntar a producción. |
| M01 | Visitante/administrador | Verificar que oferta, suscripción de prueba, catálogos y Delivery no cobren ni incorporen usuarios reales. |
| M02 | Todos los roles | En iPhone y escritorio, revisar texto legible, botones centrados, contraste, enlaces, mensajes de error/éxito, scroll sin superposiciones. |

## Resultado y puertas

Una prueba visual requiere interacción con un entorno de pruebas configurado; el
CI automatizado no sustituye esta evidencia. Cada caso fallido debe registrarse
con pasos, entorno, comportamiento esperado/observado y prioridad. Bloquear
lanzamiento si falla la privacidad, permisos, seguridad, contratación o cobros.

Separadamente: revisión jurídica de textos y consentimiento/aceptación, facultades
del administrador, titular y domicilio a confirmar, revisión contable/alta
fiscal y factura electrónica, marca, privacidad, conservación y eliminación,
proveedores, incidentes, seguridad de producción, copias externas y restauración.
Consultar [LAUNCH_CHECKLIST.md](LAUNCH_CHECKLIST.md), [PRIMER_CLIENTE_LEGAL.md](PRIMER_CLIENTE_LEGAL.md)
y [LEGAL_COMPLIANCE.md](LEGAL_COMPLIANCE.md). No considerar ninguna puerta cerrada
solo por existir una pantalla o un botón.

Estado inicial de este recorrido: pendiente de ejecución manual.
