# Decisiones de diseño

Registro de decisiones que afectan los cálculos o el alcance. Una decisión pendiente se resuelve en equipo (o con el profesor) antes de programar la parte afectada.

## Tomadas para el Hito 2 (26/11/2026)

| ID | Decisión | Motivo |
|---|---|---|
| D-01 | Los días se cuentan con la convención **30/360 europea**: todos los meses tienen 30 días y el día 31 cuenta como 30 (`dias360` en `finanzas/fechas.ts`). | El enunciado exige base de 360 días y mes comercial de 30. Los casos de prueba del informe dan los mismos resultados. |
| D-02 | La **tienda define su moneda** (PEN o USD) y sus clientes y productos operan en ella, sin conversión. | Evita mezclar monedas en un mismo listado de pago. |
| D-03 | El **listado de pago se genera bajo demanda**: al consultarlo, si el corte ya pasó y no existe, se calcula y se guarda. | Un servidor gratuito se suspende sin tráfico; una tarea programada no es confiable. |
| D-08 | Las fechas viajan como texto `AAAA-MM-DD` y las fechas-hora como `AAAA-MM-DDTHH:mm`, en hora de Lima. | `Date` de JavaScript corre los días al cambiar de zona horaria. |
| D-09 | Las tasas se guardan en porcentaje con 7 decimales; los cálculos usan la tasa con toda su precisión y `decimal.js`. Los montos se redondean a 2 decimales (mitad hacia arriba) en cada paso. | Anexo A del enunciado. |
| D-11 | Base de datos con **Drizzle ORM** en lugar de Prisma. En local y en pruebas se usa **PGlite** (PostgreSQL embebido en Node); en producción, PostgreSQL (Neon) con la misma migración. | Nadie necesita instalar PostgreSQL ni Docker, y las pruebas corren contra un PostgreSQL real en memoria. |
| D-12 | Frontend sin Tailwind ni TanStack Query: CSS propio (a partir del diseño de Juan) y un pequeño hook `useCarga`. | Menos dependencias y menos curva de aprendizaje para el equipo en dos semanas. |
| D-10 | En cuotas, la última cuota absorbe la diferencia de redondeo para que el saldo cierre en 0,00. | Informe, caso 1. |

## Tomadas (desde el Hito 1)

| ID | Decisión | Motivo |
|---|---|---|
| D-04 | La capitalización por gracia total requiere pacto expreso al registrar al cliente. | Art. 1249 del Código Civil. |
| D-05 | La mora no se capitaliza ni se cobran penalidades adicionales. | Referencia de la Ley 31143. |
| D-06 | Una compra posterior al corte pasa al ciclo siguiente. | Enunciado, punto 5. |
| D-07 | Si el mes no tiene el día configurado, se usa el último día del mes. | Evitar fechas inválidas. |
