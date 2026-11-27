import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Cada archivo de pruebas levanta un PostgreSQL embebido (PGlite) en memoria; en equipos lentos
    // o en CI, preparar la base de datos puede tardar más que el límite por defecto de 10 s.
    hookTimeout: 60_000,
    testTimeout: 30_000,
  },
});
