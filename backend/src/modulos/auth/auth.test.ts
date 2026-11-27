import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import express from 'express';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { eq } from 'drizzle-orm';
import { manejadorDeErrores } from '../../comun/errores.js';
import { bitacora, tiendas } from '../../db/esquema.js';
import { crearApp } from '../../app.js';
import { crearEntorno, type Entorno } from '../../pruebas/entorno.js';
import { autenticar, autorizar } from './auth.middleware.js';

let e: Entorno;
let idTienda: number;

beforeAll(async () => {
  e = await crearEntorno();
  const [t] = await e.db.insert(tiendas).values({ ruc: '20123456789', razonSocial: 'Bodega Rosa', giro: 'Bodega' }).returning();
  const [cerrada] = await e.db
    .insert(tiendas)
    .values({ ruc: '20999999999', razonSocial: 'Bodega Cerrada', giro: 'Bodega', estado: 'INACTIVO' })
    .returning();
  idTienda = t.id;
  await e.crearUsuario({ username: 'admin', clave: 'clave-admin', rol: 'ADMIN_SISTEMA' });
  await e.crearUsuario({ username: 'bodega', clave: 'clave-bodega', rol: 'ADMIN_TIENDA', tiendaId: t.id });
  await e.crearUsuario({ username: 'baja', clave: 'clave-baja', rol: 'ADMIN_TIENDA', tiendaId: t.id, estado: 'INACTIVO' });
  await e.crearUsuario({ username: 'cerrada', clave: 'clave-cerrada', rol: 'ADMIN_TIENDA', tiendaId: cerrada.id });
});

afterAll(() => e.cerrar());

const login = (username: string, password: string) => request(e.app).post('/api/auth/login').send({ username, password });

describe('POST /api/auth/login', () => {
  it('devuelve token y datos del usuario sin la clave', async () => {
    const res = await login('bodega', 'clave-bodega');
    expect(res.status).toBe(200);
    expect(typeof res.body.token).toBe('string');
    expect(res.body.usuario).toMatchObject({ username: 'bodega', rol: 'ADMIN_TIENDA', idTienda, idCliente: null });
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');
    expect(res.body.tienda).toEqual({ razonSocial: 'Bodega Rosa', moneda: 'PEN' });
  });

  it('registra el inicio de sesión en la bitácora', async () => {
    const filas = await e.db.select().from(bitacora).where(eq(bitacora.operacion, 'INICIAR_SESION'));
    expect(filas.length).toBeGreaterThan(0);
  });

  it('rechaza una clave incorrecta con un mensaje genérico', async () => {
    const res = await login('bodega', 'otra');
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Usuario o clave incorrectos');
  });

  it('da el mismo mensaje si el usuario no existe', async () => {
    const res = await login('nadie', 'x');
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Usuario o clave incorrectos');
  });

  it('no deja entrar a un usuario dado de baja aunque la clave sea correcta', async () => {
    expect((await login('baja', 'clave-baja')).status).toBe(401);
  });

  it('no deja entrar al usuario de una tienda dada de baja', async () => {
    expect((await login('cerrada', 'clave-cerrada')).status).toBe(401);
  });

  it('valida que lleguen usuario y clave', async () => {
    const res = await request(e.app).post('/api/auth/login').send({ username: 'bodega' });
    expect(res.status).toBe(400);
  });
});

describe('GET /api/auth/me', () => {
  it('devuelve la sesión con un token válido', async () => {
    const res = await request(e.app).get('/api/auth/me').set('Authorization', await e.sesion('admin', 'clave-admin'));
    expect(res.status).toBe(200);
    expect(res.body.usuario.rol).toBe('ADMIN_SISTEMA');
    expect(res.body.tienda).toBeNull();
  });

  it('rechaza una petición sin token', async () => {
    expect((await request(e.app).get('/api/auth/me')).status).toBe(401);
  });

  it('rechaza un token firmado con otro secreto', async () => {
    const falso = jwt.sign({ id: 1, username: 'admin', rol: 'ADMIN_SISTEMA' }, 'otro-secreto');
    const res = await request(e.app).get('/api/auth/me').set('Authorization', `Bearer ${falso}`);
    expect(res.status).toBe(401);
  });

  it('rechaza un token vencido', async () => {
    const vencido = jwt.sign({ id: 1, username: 'admin', rol: 'ADMIN_SISTEMA' }, process.env.JWT_SECRET!, { expiresIn: -10 });
    const res = await request(e.app).get('/api/auth/me').set('Authorization', `Bearer ${vencido}`);
    expect(res.status).toBe(401);
  });
});

describe('autorizar(rol)', () => {
  const app = express();
  app.get('/solo-tienda', autenticar, autorizar('ADMIN_TIENDA'), (_req, res) => {
    res.json({ ok: true });
  });
  app.use(manejadorDeErrores);

  it('permite el acceso al rol indicado', async () => {
    const res = await request(app).get('/solo-tienda').set('Authorization', await e.sesion('bodega', 'clave-bodega'));
    expect(res.status).toBe(200);
  });

  it('devuelve 403 a otro rol', async () => {
    const res = await request(app).get('/solo-tienda').set('Authorization', await e.sesion('admin', 'clave-admin'));
    expect(res.status).toBe(403);
  });
});

describe('Protección contra fuerza bruta', () => {
  it('bloquea la IP tras varios intentos fallidos, pero no cuenta los exitosos', async () => {
    const app = crearApp(e.db, { intentosLogin: 3 });
    const intentar = (password: string) => request(app).post('/api/auth/login').send({ username: 'bodega', password });
    expect((await intentar('clave-bodega')).status).toBe(200);
    for (let i = 0; i < 3; i++) expect((await intentar('mala')).status).toBe(401);
    const bloqueado = await intentar('clave-bodega');
    expect(bloqueado.status).toBe(429);
    expect(bloqueado.body.error).toMatch(/Demasiados intentos/);
  });

  it('envía cabeceras de seguridad', async () => {
    const res = await request(e.app).get('/api/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });
});

describe('CORS', () => {
  it('acepta el frontend configurado y cualquier puerto de localhost, pero no otros sitios', async () => {
    process.env.FRONTEND_URL = 'https://apunta.vercel.app';
    const app = crearApp(e.db);
    const origen = async (o: string) => (await request(app).get('/api/health').set('Origin', o)).headers['access-control-allow-origin'];
    expect(await origen('https://apunta.vercel.app')).toBe('https://apunta.vercel.app');
    expect(await origen('http://localhost:5174')).toBe('http://localhost:5174');
    expect(await origen('https://sitio-malicioso.com')).toBeUndefined();
    delete process.env.FRONTEND_URL;
  });
});
