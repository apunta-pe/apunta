import { defineConfig } from 'drizzle-kit';

// Genera las migraciones SQL a partir de src/db/esquema.ts:  npm run db:generar
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/esquema.ts',
  out: './drizzle',
});
