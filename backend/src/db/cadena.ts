/** Toma la cadena de PostgreSQL de un texto pegado, aunque venga con `psql`, comillas o espacios. */
export function extraerCadena(texto: string): string | null {
  return /postgres(?:ql)?:\/\/[^\s'"]+/.exec(texto)?.[0] ?? null;
}
