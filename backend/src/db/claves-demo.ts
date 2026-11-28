/**
 * Clave de un usuario de demostración. Las de desarrollo están en el repositorio, que es público,
 * así que en una base PostgreSQL hay que indicar una propia en `CLAVE_DEMO`.
 */
export function claveDemo(deDesarrollo: string, env: Record<string, string | undefined> = process.env): string {
  const propia = env.CLAVE_DEMO ?? '';
  if (propia.length >= 8) return propia;
  if (propia || /^postgres(ql)?:\/\//.test(env.DATABASE_URL ?? '')) {
    throw new Error('Defina CLAVE_DEMO con al menos 8 caracteres antes de sembrar los datos de demostración.');
  }
  return deDesarrollo;
}
