import { describe, expect, it } from 'vitest';
import { dinero, fecha, nombreModalidad, tasaFraccion, tasaPorcentaje } from './formato';

describe('formato', () => {
  it('muestra montos con 2 decimales y el símbolo de la moneda', () => {
    expect(dinero('214.43')).toBe('S/ 214.43');
    expect(dinero(1234.5, 'USD')).toBe('US$ 1,234.50');
    expect(dinero(null)).toBe('—');
  });

  it('muestra fechas como dd/mm/aaaa, con hora si la tiene', () => {
    expect(fecha('2026-09-15')).toBe('15/09/2026');
    expect(fecha('2026-09-15T10:30')).toBe('15/09/2026 10:30');
    expect(fecha('')).toBe('—');
  });

  it('muestra tasas con 7 decimales', () => {
    expect(tasaFraccion('0.4257609')).toBe('42.5760900 %');
    expect(tasaPorcentaje('36.0000000')).toBe('36.0000000 %');
  });

  it('traduce la modalidad', () => {
    expect(nombreModalidad('CUOTAS')).toBe('En cuotas');
    expect(nombreModalidad('FIN_MES')).toBe('Fin de mes');
  });
});
