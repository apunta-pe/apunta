# Motor financiero

Responsable: Mateo.

Módulo **puro**: recibe datos y devuelve resultados. No importa Express, Prisma ni nada de la base de datos.

- Toda operación monetaria usa `decimal.js`, nunca `number`.
- Montos redondeados a 2 decimales; tasas con al menos 7.
- Las reglas están en `docs/reglas-de-negocio.md` y las fórmulas en la sección 6.3 del informe.

Funciones esperadas: `convertirATEA`, `tem`, `determinarCiclo`, `interesPorDias`, `capitalizar`,
`cronogramaFrances`, `interesMoratorio`, `imputarPago`.

Las pruebas de `casos.test.ts` vienen del informe (sección 6.4). Están como `it.todo`:
cámbialas a `it(...)` a medida que implementes cada función.
