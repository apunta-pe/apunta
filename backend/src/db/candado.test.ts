import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { tomarCandado } from './candado.js';

const carpeta = () => join(mkdtempSync(join(tmpdir(), 'apunta-')), 'datos');

describe('Candado de la base de datos local', () => {
  it('impide abrir la misma carpeta dos veces', () => {
    const c = carpeta();
    const soltar = tomarCandado(c);
    writeFileSync(`${c}.lock`, String(process.ppid)); // simula otro proceso vivo (el padre)
    expect(() => tomarCandado(c)).toThrow(/ya está abierta por otro proceso/);
    soltar();
  });

  it('se puede volver a tomar después de soltarlo', () => {
    const c = carpeta();
    tomarCandado(c)();
    expect(() => tomarCandado(c)()).not.toThrow();
  });

  it('reemplaza el candado de un proceso que ya terminó', () => {
    const c = carpeta();
    writeFileSync(`${c}.lock`, '999999');
    expect(() => tomarCandado(c)()).not.toThrow();
  });
});
