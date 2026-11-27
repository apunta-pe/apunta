/**
 * Utilidades para pruebas de la API: base de datos PGlite en memoria con las migraciones,
 * la app de Express y atajos para crear usuarios e iniciar sesión.
 */
import request from 'supertest';
import { crearApp, type OpcionesApp } from '../app.js';
import { conectarEnMemoria, type BaseDeDatos } from '../db/conexion.js';
import { usuarios } from '../db/esquema.js';
import { hashearClave } from '../modulos/auth/auth.servicio.js';
import type { Rol } from '../modulos/auth/auth.tipos.js';

process.env.JWT_SECRET ??= 'secreto-de-prueba';

export interface Entorno {
  db: BaseDeDatos;
  app: ReturnType<typeof crearApp>;
  cerrar(): Promise<void>;
  crearUsuario(datos: { username: string; clave: string; rol: Rol; tiendaId?: number; clienteId?: number; estado?: string }): Promise<number>;
  /** Inicia sesión y devuelve la cabecera Authorization lista para usar. */
  sesion(username: string, clave: string): Promise<string>;
}

export async function crearEntorno(opciones: OpcionesApp = {}): Promise<Entorno> {
  const conexion = await conectarEnMemoria();
  // Las pruebas hacen muchos inicios de sesión: el límite de intentos se prueba aparte.
  const app = crearApp(conexion.db, { intentosLogin: 1000, ...opciones });
  return {
    db: conexion.db,
    app,
    cerrar: conexion.cerrar,
    async crearUsuario(d) {
      const [u] = await conexion.db
        .insert(usuarios)
        .values({
          username: d.username,
          passwordHash: await hashearClave(d.clave),
          rol: d.rol,
          tiendaId: d.tiendaId ?? null,
          clienteId: d.clienteId ?? null,
          estado: d.estado ?? 'ACTIVO',
        })
        .returning({ id: usuarios.id });
      return u.id;
    },
    async sesion(username, clave) {
      const res = await request(app).post('/api/auth/login').send({ username, password: clave });
      if (res.status !== 200) throw new Error(`No se pudo iniciar sesión como ${username}: ${res.body.error}`);
      return `Bearer ${res.body.token}`;
    },
  };
}
