import { describe, it } from 'vitest';

// Casos de prueba del informe (sección 6.4). Los valores esperados son los del informe.

describe('Caso 1: compra en cuotas con gracia total', () => {
  // Compra 15/09/2026 por S/ 600,00 en 3 cuotas. TNA 36% capitalizable cada 30 días.
  // Corte día 20 a las 23:59, pago día 26.
  it.todo('convierte TNA 36% (m = 12) a TEA 0.4257609');
  it.todo('obtiene TEM 0.0300000');
  it.todo('ubica la compra en el ciclo con corte 20/09/2026 y pago 26/09/2026');
  it.todo('cuenta 11 días de gracia y capitaliza a S/ 606.54');
  it.todo('calcula la cuota en S/ 214.43');
  it.todo('genera el cronograma: 26/10 (18.20 | 196.23 | 410.31), 26/11 (12.31 | 202.12 | 208.19), 26/12 (6.25 | 208.19 | cuota 214.44 | 0.00)');
});

describe('Caso 2: compras a fin de mes con mora', () => {
  // TEA 36%, TEA moratoria 48%, corte día 20, pago día 26.
  it.todo('compra de S/ 150.00 el 05/09: 21 días, interés S/ 2.71');
  it.todo('compra de S/ 80.00 el 15/09: 11 días, interés S/ 0.76');
  it.todo('total del listado al 26/09: S/ 233.47');
  it.todo('pago el 03/10: 7 días de mora, interés moratorio S/ 1.79, total S/ 235.26');
  it.todo('imputa el pago: mora 1.79, interés 3.47, capital 230.00');
});

describe('Caso 3: reglas de validación', () => {
  it.todo('compra del 22/09 (corte 20/09) pasa al ciclo con pago 26/10: 34 días, interés S/ 1.18');
  it.todo('rechaza la compra si deuda vigente + compra supera el límite (900 + 150 > 1000)');
  it.todo('rechaza 6 cuotas si el máximo del cliente es 4 meses');
  it.todo('rechaza un pago parcial (100.00 frente a 233.47)');
});
