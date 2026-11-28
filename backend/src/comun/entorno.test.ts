import { describe, expect, it } from 'vitest';
import { problemasDeProduccion } from './entorno.js';

const buena = { RENDER: 'true', DATABASE_URL: 'postgresql://u:c@host/apunta', ADMIN_PASSWORD: 'una-clave-larga' };

describe('problemasDeProduccion', () => {
  it('no exige nada en desarrollo local', () => {
    expect(problemasDeProduccion({})).toEqual([]);
  });

  it('acepta una configuración completa', () => {
    expect(problemasDeProduccion(buena)).toEqual([]);
  });

  it('rechaza una base de datos que no sea PostgreSQL, porque los datos se perderían', () => {
    expect(problemasDeProduccion({ ...buena, DATABASE_URL: undefined })).toHaveLength(1);
    expect(problemasDeProduccion({ ...buena, DATABASE_URL: './.datos' })).toHaveLength(1);
  });

  it('rechaza una clave de administrador ausente, vacía, corta o la de ejemplo', () => {
    for (const ADMIN_PASSWORD of [undefined, '', 'corta', 'admin123', 'cambiar-esta-clave']) {
      expect(problemasDeProduccion({ ...buena, ADMIN_PASSWORD })).toHaveLength(1);
    }
  });
});
