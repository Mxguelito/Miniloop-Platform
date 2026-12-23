# MiniLoop — Validación funcional de cobranzas

Usar exclusivamente una base de desarrollo, un consorcio de prueba y personas ficticias.
No realizar transferencias ni cobros reales. Los importes y porcentajes siguientes
son ejemplos técnicos, no condiciones de cobro recomendadas.

## Preparación

- Actualizar la rama main y ejecutar Alembic desde backend.
- Comprobar que la revisión sea e62b89d01f34 (head).
- Levantar backend y frontend e ingresar como administrador.
- Usar dos unidades ficticias sin deuda inicial: A y B.
- Crear una expensa de $10.000 para A en un período pasado; otra de $8.000
  para B en un período actual. No registrar pagos aún.

## Secuencia principal

| Paso | Acción | Resultado esperado |
| --- | --- | --- |
| 1 | Abrir Cuentas corrientes | Capital pendiente $18.000; vencido $0; saldo total $18.000. |
| 2 | Asignar al período pasado un vencimiento anterior a hoy y posterior o igual al inicio del período | Capital vencido $10.000; B no cambia. |
| 3 | Calcular interés de prueba del 5% sobre A | Vista previa de una expensa, $10.000 de base y $500 de recargo; no se modifica el saldo todavía. |
| 4 | Confirmar vista previa | A debe $10.500; B $8.000; saldo total $18.500. No aparece ingreso por $500. |
| 5 | Volver a calcular igual dentro del mismo mes | No puede duplicarse ese recargo activo. |
| 6 | Registrar cobro de capital de A por $4.000 | A debe $6.500, con capital $6.000 y recargo $500; ingresos aumentan $4.000. |
| 7 | Intentar registrar $6.001 de capital | Operación rechazada; el saldo no cambia. |
| 8 | Registrar cobro del recargo por $500 | A debe $6.000; ingresos acumulados de la prueba $4.500. |
| 9 | Desde Expensas registrar el pago habitual del capital restante | A queda sin saldo; ingresos acumulados de la prueba $10.500. |
| 10 | Descargar PDF de A | Expensas, recargos y cobros vinculados identificables; saldo cero. |
| 11 | Iniciar sesión como miembro de A | Ve solo su cuenta; no tiene controles administrativos ni acceso a la cuenta de B. |
| 12 | Revisar ingresos, resumen económico y liquidación del período de cobro | El efectivo efectivamente registrado suma $10.500, sin contar el capital pendiente de B ni recargos impagos. |

## Casos de error / seguridad

- Calcular una vista previa, abrir otra sesión administrativa, pagar una parte
  del capital y confirmar la vista previa original: debe ser rechazada.
- Intentar volver a fijar una fecha ya asignada: no debe sobrescribirse.
- Crear un recargo de prueba sin cobrarlo y anularlo por un motivo: debe quedar
  en el historial y salir del saldo pendiente.
- Intentar anular un recargo con cobro: debe rechazarse.
- Revisar navegación y formularios en pantalla de escritorio y móvil.
- Verificar que las liquidaciones cerradas anteriormente no cambien.
- Comprobar que el ranking voluntario no exponga información de deudores.

## Registro de resultados

Anotar fecha, commit, revisión Alembic, paso, resultado obtenido y evidencia
de cada fallo. No considerar superada una prueba si no se comprobó.
