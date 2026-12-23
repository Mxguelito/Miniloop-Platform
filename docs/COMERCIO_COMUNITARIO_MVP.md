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
