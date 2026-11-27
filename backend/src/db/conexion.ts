/**
 * Conexión a la base de datos.
 *
 * - Producción: PostgreSQL (Neon) si `DATABASE_URL` empieza con postgres:// o postgresql://.
 * - Desarrollo: PGlite, un PostgreSQL real embebido, guardado en la carpeta de `DATABASE_URL`
 *   (por defecto `./.datos`). No hay que instalar nada.
 * - Pruebas: PGlite en memoria (`memory://`).
 *
 * En los tres casos se aplican las migraciones de la carpeta `drizzle/` al conectar.
 */
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { drizzle as drizzlePglite } from 'drizzle-orm/pglite';
import { migrate as migratePglite } from 'drizzle-orm/pglite/migrator';
import { drizzle as drizzlePg } from 'drizzle-orm/node-postgres';
import { migrate as migratePg } from 'drizzle-orm/node-postgres/migrator';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import pg from 'pg';
import * as esquema from './esquema.js';

export type BaseDeDatos = PgDatabase<PgQueryResultHKT, typeof esquema>;
export type Transaccion = Parameters<Parameters<BaseDeDatos['transaction']>[0]>[0];
/** La base de datos o una transacción en curso. */
export type Ejecutor = BaseDeDatos | Transaccion;

export interface Conexion {
  db: BaseDeDatos;
  cerrar(): Promise<void>;
}

const CARPETA_MIGRACIONES = fileURLToPath(new URL('../../drizzle', import.meta.url));

export async function conectar(url = process.env.DATABASE_URL ?? './.datos'): Promise<Conexion> {
  if (/^postgres(ql)?:\/\//.test(url)) {
    const pool = new pg.Pool({ connectionString: url });
    const db = drizzlePg(pool, { schema: esquema });
    await migratePg(db, { migrationsFolder: CARPETA_MIGRACIONES });
    return { db: db as unknown as BaseDeDatos, cerrar: () => pool.end() };
  }

  const cliente = new PGlite(url);
  const db = drizzlePglite(cliente, { schema: esquema });
  await migratePglite(db, { migrationsFolder: CARPETA_MIGRACIONES });
  return { db: db as unknown as BaseDeDatos, cerrar: () => cliente.close() };
}

/** Base de datos vacía en memoria, con las migraciones aplicadas. Para pruebas. */
export function conectarEnMemoria(): Promise<Conexion> {
  return conectar('memory://');
}
