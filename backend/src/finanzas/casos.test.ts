import { describe, expect, it } from 'vitest';
import {
  calcularCompraEnCuotas,
  calcularCompraFinMes,
  convertirATEA,
  dec,
  determinarCiclo,
  imputarPago,
  interesMoratorio,
  r7,
  tem,
  type CondicionesCredito,
} from './motor.js';
import { dias360 } from './fechas.js';

// Casos de prueba del informe (sección 6.4). Los valores esperados son los del informe.

const fx = (v: { toFixed(n: number): string }) => v.toFixed(2);

describe('Caso 1: compra en cuotas con gracia total', () => {
  // Compra 15/09/2026 por S/ 600,00 en 3 cuotas. TNA 36% capitalizable cada 30 días.
  // Corte día 20 a las 23:59, pago día 26.
  const c: CondicionesCredito = { tipoTasa: 'NOMINAL', tasa: 36, capitalizacionDias: 30, diaCorte: 20, horaCorte: '23:59', diaPago: 26 };
  const r = calcularCompraEnCuotas(600, 3, '2026-09-15T10:30', c);

  it('convierte TNA 36% (m = 12) a TEA 0.4257609', () => {
    expect(r7(r.tea).toFixed(7)).toBe('0.4257609');
  });

  it('obtiene TEM 0.0300000', () => {
    expect(r7(tem(r.tea)).toFixed(7)).toBe('0.0300000');
  });

  it('ubica la compra en el ciclo con corte 20/09/2026 y pago 26/09/2026', () => {
    expect(r.ciclo).toEqual({ fechaCorte: '2026-09-20', fechaPago: '2026-09-26' });
  });

  it('cuenta 11 días de gracia y capitaliza a S/ 606.54', () => {
    expect(r.dias).toBe(11);
    expect(fx(r.capitalizado)).toBe('606.54');
  });

  it('calcula la cuota en S/ 214.43', () => {
    expect(fx(r.cuotas[0].cuota)).toBe('214.43');
  });

  it('genera el cronograma del informe; la última cuota absorbe el redondeo', () => {
    const filas = r.cuotas.map((q) => [q.fechaVencimiento, fx(q.interes), fx(q.amortizacion), fx(q.cuota), fx(q.saldoFinal)]);
    expect(filas).toEqual([
      ['2026-10-26', '18.20', '196.23', '214.43', '410.31'],
      ['2026-11-26', '12.31', '202.12', '214.43', '208.19'],
      ['2026-12-26', '6.25', '208.19', '214.44', '0.00'],
    ]);
  });
});

describe('Caso 2: compras a fin de mes con mora', () => {
  // TEA 36%, TEA moratoria 48%, corte día 20, pago día 26.
  const c: CondicionesCredito = { tipoTasa: 'EFECTIVA', tasa: 36, diaCorte: 20, horaCorte: '23:59', diaPago: 26 };
  const a = calcularCompraFinMes(150, '2026-09-05T09:00', c);
  const b = calcularCompraFinMes(80, '2026-09-15T18:00', c);
  const total = a.total.plus(b.total);
  const mora = interesMoratorio(total, convertirATEA('EFECTIVA', 48), dias360('2026-09-26', '2026-10-03'));

  it('compra de S/ 150.00 el 05/09: 21 días, interés S/ 2.71', () => {
    expect(a.dias).toBe(21);
    expect(fx(a.interes)).toBe('2.71');
    expect(a.ciclo.fechaPago).toBe('2026-09-26');
  });

  it('compra de S/ 80.00 el 15/09: 11 días, interés S/ 0.76', () => {
    expect(b.dias).toBe(11);
    expect(fx(b.interes)).toBe('0.76');
  });

  it('total del listado al 26/09: S/ 233.47', () => {
    expect(fx(total)).toBe('233.47');
  });

  it('pago el 03/10: 7 días de mora, interés moratorio S/ 1.79, total S/ 235.26', () => {
    expect(dias360('2026-09-26', '2026-10-03')).toBe(7);
    expect(fx(mora)).toBe('1.79');
    expect(fx(total.plus(mora))).toBe('235.26');
  });

  it('imputa el pago: mora 1.79, interés 3.47, capital 230.00', () => {
    const imp = imputarPago('235.26', { mora, interes: a.interes.plus(b.interes), capital: a.capital.plus(b.capital) });
    expect([fx(imp.mora), fx(imp.interes), fx(imp.capital)]).toEqual(['1.79', '3.47', '230.00']);
  });
});

describe('Caso 3: reglas de validación', () => {
  const c: CondicionesCredito = { tipoTasa: 'EFECTIVA', tasa: 36, diaCorte: 20, horaCorte: '23:59', diaPago: 26 };

  it('compra del 22/09 (corte 20/09) pasa al ciclo con pago 26/10: 34 días, interés S/ 1.18', () => {
    const r = calcularCompraFinMes(40, '2026-09-22T10:00', c);
    expect(r.ciclo).toEqual({ fechaCorte: '2026-10-20', fechaPago: '2026-10-26' });
    expect(r.dias).toBe(34);
    expect(fx(r.interes)).toBe('1.18');
  });

  // El rechazo por límite y por meses máximos se valida en el servicio de compras, que conoce la
  // deuda vigente y las condiciones del cliente; sus pruebas están en el módulo de compras.

  it('rechaza un pago parcial (100.00 frente a 233.47)', () => {
    const deuda = { mora: dec(0), interes: dec('3.47'), capital: dec('230.00') };
    expect(() => imputarPago(100, deuda)).toThrow(/pagos parciales/);
  });
});

describe('Ciclo de corte y pago (bordes)', () => {
  const base = { diaCorte: 20, horaCorte: '18:00', diaPago: 26 };

  it('una compra exactamente a la hora de corte entra al ciclo actual', () => {
    expect(determinarCiclo('2026-09-20T18:00', base).fechaCorte).toBe('2026-09-20');
  });

  it('un minuto después de la hora de corte pasa al ciclo siguiente', () => {
    expect(determinarCiclo('2026-09-20T18:01', base).fechaCorte).toBe('2026-10-20');
  });

  it('si el día de pago es menor que el de corte, el pago cae el mes siguiente', () => {
    expect(determinarCiclo('2026-09-10T10:00', { diaCorte: 25, horaCorte: '23:59', diaPago: 5 })).toEqual({
      fechaCorte: '2026-09-25',
      fechaPago: '2026-10-05',
    });
  });

  it('usa el último día del mes cuando el mes no tiene el día configurado (RN-05)', () => {
    expect(determinarCiclo('2026-02-10T10:00', { diaCorte: 31, horaCorte: '23:59', diaPago: 30 })).toEqual({
      fechaCorte: '2026-02-28',
      fechaPago: '2026-03-30',
    });
  });

  it('el cronograma conserva el día de pago aunque un mes no lo tenga', () => {
    const c: CondicionesCredito = { tipoTasa: 'EFECTIVA', tasa: 24, diaCorte: 25, horaCorte: '23:59', diaPago: 31 };
    const r = calcularCompraEnCuotas(1000, 4, '2026-10-10T10:00', c);
    expect(r.ciclo.fechaPago).toBe('2026-10-31');
    expect(r.cuotas.map((q) => q.fechaVencimiento)).toEqual(['2026-11-30', '2026-12-31', '2027-01-31', '2027-02-28']);
  });
});

describe('Conteo de días 30/360', () => {
  it('trata el día 31 como 30', () => {
    expect(dias360('2026-10-31', '2026-11-30')).toBe(30);
    expect(dias360('2026-12-15', '2027-01-15')).toBe(30);
  });
});

describe('Sin mora cuando se paga a tiempo', () => {
  it('no hay interés moratorio con 0 días de atraso', () => {
    expect(fx(interesMoratorio(500, 0.48, 0))).toBe('0.00');
  });
});
