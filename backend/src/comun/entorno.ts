/** Claves que figuran en el repositorio y por eso no sirven en producción. */
const CLAVES_PUBLICAS = ['admin123', 'cambiar-esta-clave'];

/**
 * Errores de configuración que impiden arrancar en producción (Render define `RENDER=true`).
 * En local no exige nada.
 */
export function problemasDeProduccion(env: Record<string, string | undefined>): string[] {
  if (!env.RENDER && env.NODE_ENV !== 'production') return [];
  const problemas: string[] = [];
  if (!/^postgres(ql)?:\/\//.test(env.DATABASE_URL ?? '')) {
    problemas.push('DATABASE_URL debe ser la cadena de PostgreSQL (postgresql://…). Sin ella los datos se borran en cada reinicio.');
  }
  const clave = env.ADMIN_PASSWORD ?? '';
  if (clave.length < 8 || CLAVES_PUBLICAS.includes(clave)) {
    problemas.push('ADMIN_PASSWORD debe tener al menos 8 caracteres y no ser una clave de ejemplo.');
  }
  return problemas;
}
