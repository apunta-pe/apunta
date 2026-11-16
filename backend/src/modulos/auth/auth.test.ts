import { beforeAll, describe, expect, it } from 'vitest';
import express from 'express';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { crearApp } from '../../app.js';
import { manejadorDeErrores } from '../../comun/errores.js';
import { autenticar, autorizar } from './auth.middleware.js';
import { hashearClave } from './auth.servicio.js';
import type { Usuario } from './auth.tipos.js';
import { UsuariosEnMemoria } from './usuarios.memoria.js';

process.env.JWT_SECRET = 'secreto-de-prueba';

let usuarios: UsuariosEnMemoria;

beforeAll(async () => {
  const base = { idTienda: null, idCliente: null } as const;
  const lista: Usuario[] = [
    { id: 1, username: 'admin', passwordHash: await hashearClave('clave-admin'), rol: 'ADMIN_SISTEMA', estado: 'ACTIVO', ...base },
    { id: 2, username: 'bodega', passwordHash: await hashearClave('clave-bodega'), rol: 'ADMIN_TIENDA', estado: 'ACTIVO', idTienda: 10, idCliente: null },
    { id: 3, username: 'baja', passwordHash: await hashearClave('clave-baja'), rol: 'CLIENTE', estado: 'INACTIVO', idTienda: 10, idCliente: 5 },
  ];
  usuarios = new UsuariosEnMemoria(lista);
});

const login = (username: string, password: string) =>
  request(crearApp({ usuarios })).post('/api/auth/login').send({ username, password });

describe('POST /api/auth/login', () => {
  it('devuelve token y datos del usuario sin la clave', async () => {
    const res = await login('bodega', 'clave-bodega');
    expect(res.status).toBe(200);
    expect(typeof res.body.token).toBe('string');
    expect(res.body.usuario).toEqual({ id: 2, username: 'bodega', rol: 'ADMIN_TIENDA', idTienda: 10, idCliente: null });
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');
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
    const res = await login('baja', 'clave-baja');
    expect(res.status).toBe(401);
  });

  it('valida que lleguen usuario y clave', async () => {
    const res = await request(crearApp({ usuarios })).post('/api/auth/login').send({ username: 'bodega' });
    expect(res.status).toBe(400);
  });
});

describe('GET /api/auth/me', () => {
  it('devuelve la sesión con un token válido', async () => {
    const { body } = await login('admin', 'clave-admin');
    const res = await request(crearApp({ usuarios })).get('/api/auth/me').set('Authorization', `Bearer ${body.token}`);
    expect(res.status).toBe(200);
    expect(res.body.usuario.rol).toBe('ADMIN_SISTEMA');
  });

  it('rechaza una petición sin token', async () => {
    const res = await request(crearApp({ usuarios })).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('rechaza un token firmado con otro secreto', async () => {
    const falso = jwt.sign({ id: 1, username: 'admin', rol: 'ADMIN_SISTEMA' }, 'otro-secreto');
    const res = await request(crearApp({ usuarios })).get('/api/auth/me').set('Authorization', `Bearer ${falso}`);
    expect(res.status).toBe(401);
  });

  it('rechaza un token vencido', async () => {
    const vencido = jwt.sign({ id: 1, username: 'admin', rol: 'ADMIN_SISTEMA' }, 'secreto-de-prueba', { expiresIn: -10 });
    const res = await request(crearApp({ usuarios })).get('/api/auth/me').set('Authorization', `Bearer ${vencido}`);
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
    const { body } = await login('bodega', 'clave-bodega');
    const res = await request(app).get('/solo-tienda').set('Authorization', `Bearer ${body.token}`);
    expect(res.status).toBe(200);
  });

  it('devuelve 403 a otro rol', async () => {
    const { body } = await login('admin', 'clave-admin');
    const res = await request(app).get('/solo-tienda').set('Authorization', `Bearer ${body.token}`);
    expect(res.status).toBe(403);
  });
});
