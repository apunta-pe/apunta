import { describe, expect, it } from 'vitest';
import { extraerCadena } from './cadena.js';

const cadena = 'postgresql://u:c@host.neon.tech/apunta?sslmode=require&channel_binding=require';

describe('extraerCadena', () => {
  it('acepta la cadena sola', () => {
    expect(extraerCadena(cadena)).toBe(cadena);
  });

  it('quita lo que se copia de más: psql, comillas, espacios o el nombre de la variable', () => {
    for (const pegado of [`  ${cadena}  `, `psql '${cadena}'`, `"${cadena}"`, `DATABASE_URL=${cadena}`]) {
      expect(extraerCadena(pegado)).toBe(cadena);
    }
  });

  it('devuelve null si no hay una cadena de PostgreSQL', () => {
    expect(extraerCadena('')).toBeNull();
    expect(extraerCadena('Cadena')).toBeNull();
  });
});
