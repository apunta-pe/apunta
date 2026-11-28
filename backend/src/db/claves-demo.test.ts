import { describe, expect, it } from 'vitest';
import { claveDemo } from './claves-demo.js';

const neon = 'postgresql://u:c@host/apunta';

describe('claveDemo', () => {
  it('en local usa la clave de desarrollo', () => {
    expect(claveDemo('rosa12345', {})).toBe('rosa12345');
  });

  it('usa CLAVE_DEMO cuando se indica', () => {
    expect(claveDemo('rosa12345', { DATABASE_URL: neon, CLAVE_DEMO: 'otra-clave-propia' })).toBe('otra-clave-propia');
  });

  it('en PostgreSQL exige una CLAVE_DEMO de al menos 8 caracteres', () => {
    expect(() => claveDemo('rosa12345', { DATABASE_URL: neon })).toThrow('CLAVE_DEMO');
    expect(() => claveDemo('rosa12345', { DATABASE_URL: neon, CLAVE_DEMO: 'corta' })).toThrow('CLAVE_DEMO');
  });
});
