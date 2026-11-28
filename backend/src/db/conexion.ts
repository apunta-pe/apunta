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
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { drizzle as drizzlePglite } from 'drizzle-orm/pglite';
import { migrate as migratePglite } from 'drizzle-orm/pglite/migrator';
import { drizzle as drizzlePg } from 'drizzle-orm/node-postgres';
import { migrate as migratePg } from 'drizzle-orm/node-postgres/migrator';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import pg from 'pg';
import { tomarCandado } from './candado.js';
import * as esquema from './esquema.js';

export type BaseDeDatos = PgDatabase<PgQueryResultHKT, typeof esquema>;
export type Transaccion = Parameters<Parameters<BaseDeDatos['transaction']>[0]>[0];
/** La base de datos o una transacción en curso. */
export type Ejecutor = BaseDeDatos | Transaccion;

export interface Conexion {
  db: BaseDeDatos;
  cerrar(): Promise<void>;
}

/** Carpeta backend/ (este archivo está en src/db o, compilado, en dist/db). */
export const RAIZ_BACKEND = fileURLToPath(new URL('../../', import.meta.url));
const CARPETA_MIGRACIONES = resolve(RAIZ_BACKEND, 'drizzle');

/** Carga backend/.env si existe. En producción las variables vienen del entorno. */
export function cargarEntorno(): void {
  try {
    process.loadEnvFile(resolve(RAIZ_BACKEND, '.env'));
  } catch {
    // Sin archivo .env.
  }
}

export async function conectar(url = process.env.DATABASE_URL ?? './.datos'): Promise<Conexion> {
  if (/^postgres(ql)?:\/\//.test(url)) {
    const pool = new pg.Pool({ connectionString: url });
    // Neon corta las conexiones inactivas; sin este manejador, ese corte detendría el servidor.
    pool.on('error', (e) => console.error('Conexión inactiva cerrada por la base de datos:', e.message));
    const db = drizzlePg(pool, { schema: esquema });
    try {
      await migratePg(db, { migrationsFolder: CARPETA_MIGRACIONES });
    } catch (e) {
      await pool.end();
      // Drizzle solo informa la consulta fallida; el motivo (clave, host…) viene en `cause`.
      const motivo = (e as { cause?: Error }).cause?.message || (e as Error).message;
      throw new Error(`No se pudo conectar a PostgreSQL: ${motivo}`, { cause: e });
    }
    return { db: db as unknown as BaseDeDatos, cerrar: () => pool.end() };
  }

  if (url.startsWith('memory://')) {
    const cliente = new PGlite(url);
    const db = drizzlePglite(cliente, { schema: esquema });
    await migratePglite(db, { migrationsFolder: CARPETA_MIGRACIONES });
    return { db: db as unknown as BaseDeDatos, cerrar: () => cliente.close() };
  }

  // Una carpeta relativa se toma desde backend/, sin importar desde dónde se lance el servidor.
  const carpeta = resolve(RAIZ_BACKEND, url);
  const soltar = tomarCandado(carpeta);
  try {
    const cliente = new PGlite(carpeta);
    const db = drizzlePglite(cliente, { schema: esquema });
    await migratePglite(db, { migrationsFolder: CARPETA_MIGRACIONES });
    return {
      db: db as unknown as BaseDeDatos,
      cerrar: async () => {
        await cliente.close();
        soltar();
      },
    };
  } catch (e) {
    soltar();
    throw e;
  }
}

/** Base de datos vacía en memoria, con las migraciones aplicadas. Para pruebas. */
export function conectarEnMemoria(): Promise<Conexion> {
  return conectar('memory://');
}
