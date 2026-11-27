# Motor financiero

Módulo **puro**: recibe datos y devuelve resultados. No importa Express ni la base de datos.

| Archivo | Contenido |
|---|---|
| `fechas.ts` | Fechas como texto `AAAA-MM-DD` (hora de Lima), días 30/360, fin de mes, `ahoraLima()` |
| `motor.ts` | Tasas, ciclo de corte y pago, interés por días, capitalización, método francés, mora e imputación de pagos |
| `casos.test.ts` | Casos 1, 2 y 3 del informe (sección 6.4) y casos borde |

Reglas: `docs/reglas-de-negocio.md`. Decisiones de cálculo: `docs/decisiones.md` (D-01, D-08 a D-10).

- Toda operación monetaria usa `decimal.js`, nunca `number`.
- Las tasas se reciben en porcentaje (`36` = 36 %).
- Montos redondeados a 2 decimales en cada paso; tasas con toda su precisión.
