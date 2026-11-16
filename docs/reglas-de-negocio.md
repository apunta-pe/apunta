# Reglas de negocio

Fuente: enunciado del trabajo final y secciones 6.3 y 6.4 del informe del Hito 1. Cada historia de usuario debe citar las reglas que implementa.

## Convenciones de cálculo

| ID | Regla |
|---|---|
| RN-01 | Base de 360 días y mes comercial de 30 días. Montos con 2 decimales; tasas con al menos 7. Todo cálculo monetario usa `decimal.js`. |
| RN-02 | Una tasa nominal se convierte a efectiva con TEA = (1 + TNA/m)^m − 1, donde m = 360 / días de capitalización. Aplica también a la tasa moratoria. |

## Ciclo de corte y pago

| ID | Regla |
|---|---|
| RN-03 | Una compra con fecha y hora menor o igual al corte del mes entra al ciclo actual; si es posterior, pasa al ciclo siguiente. |
| RN-04 | La fecha de pago del ciclo es el primer día de pago posterior al corte. |
| RN-05 | Si el mes no tiene el día configurado de corte o de pago (por ejemplo, el 31), se usa el último día del mes. |

## Compras

| ID | Regla |
|---|---|
| RN-06 | La compra se rechaza si deuda vigente + total de la compra > límite de crédito. La deuda vigente es el capital pendiente de compras a fin de mes más el saldo de cuotas pendientes. |
| RN-07 | En cuotas, la compra se rechaza si el número de cuotas supera los meses máximos del cliente. |
| RN-08 | Las compras a crédito usan el precio de lista del producto. |
| RN-09 | Fin de mes: interés I = P · [(1 + TEA)^(d/360) − 1], con d = días entre la compra y la fecha de pago del ciclo. |
| RN-10 | Cuotas: la deuda se capitaliza hasta la fecha de pago del ciclo, S = P · (1 + TEA)^(d/360). La primera cuota vence un mes después de esa fecha. |
| RN-11 | Las cuotas siguen el método francés vencido ordinario: R = S · TEM / (1 − (1 + TEM)^(−n)), TEM = (1 + TEA)^(30/360) − 1. La última cuota absorbe el redondeo. |

## Listados y pagos

| ID | Regla |
|---|---|
| RN-12 | En la fecha de corte se genera el listado de pago de cada cliente: compras a fin de mes del ciclo ordenadas por fecha, con su interés, más las cuotas que vencen en la fecha de pago. |
| RN-13 | Si se paga después de la fecha de pago, se cobra mora M = D · [(1 + TEA mora)^(dm/360) − 1], donde D es el total que debió pagarse y dm los días de atraso. Va como ítem aparte y no se capitaliza. |
| RN-14 | No se aceptan pagos parciales: el monto debe ser igual al total más la mora. |
| RN-15 | Todo pago se imputa en este orden: mora, interés compensatorio, capital. |

## Datos y seguridad

| ID | Regla |
|---|---|
| RN-16 | Las bajas son lógicas (campo `estado`). Toda operación queda registrada en la bitácora. |
| RN-17 | Cada tienda solo ve sus productos y clientes; cada cliente solo ve su propia cuenta. |
| RN-18 | Para acceder es obligatorio iniciar sesión con usuario y clave. Las claves se guardan cifradas con bcrypt. |
