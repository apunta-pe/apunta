import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { eq, sql } from 'drizzle-orm';
import type { Correo, EnviadorCorreo } from '../../comun/correo.js';
import { crearEnviadorBrevo, crearEnviadorCorreo, ocultarCorreo } from '../../comun/correo.js';
import { bitacora, codigosVerificacion, usuarios } from '../../db/esquema.js';
import { crearEntorno, type Entorno } from '../../pruebas/entorno.js';

/** Enviador de prueba: guarda los correos en vez de enviarlos. */
const enviados: Correo[] = [];
const buzon: EnviadorCorreo = {
  async enviar(c) {
    enviados.push(c);
  },
};
const ultimoCodigo = () => /(\d{6})/.exec(enviados.at(-1)!.texto)![1];

let e: Entorno;
let idRosa: number;

beforeAll(async () => {
  e = await crearEntorno({ correo: buzon });
  idRosa = await e.crearUsuario({ username: 'rosa', clave: 'clave-rosa', rol: 'ADMIN_SISTEMA' });
  await e.db.update(usuarios).set({ correo: 'rosa@ejemplo.pe' }).where(eq(usuarios.id, idRosa));
  await e.crearUsuario({ username: 'sincorreo', clave: 'clave-sin', rol: 'ADMIN_SISTEMA' });
});

afterAll(() => e.cerrar());

// Cada prueba empieza sin códigos pendientes (y sin la espera de 30 s entre envíos).
beforeEach(async () => {
  enviados.length = 0;
  await e.db.delete(codigosVerificacion);
});

const post = (ruta: string, cuerpo: object) => request(e.app).post(`/api/auth/${ruta}`).send(cuerpo);

describe('ingreso con código por correo', () => {
  it('con clave correcta no entrega token: envía un código al correo del usuario', async () => {
    const res = await post('login', { username: 'rosa', password: 'clave-rosa' });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeUndefined();
    expect(res.body).toMatchObject({ requiereCodigo: true, correo: 'ro***@ejemplo.pe' });
    expect(enviados).toHaveLength(1);
    expect(enviados[0].para).toBe('rosa@ejemplo.pe');
    expect(enviados[0].texto).toMatch(/\b\d{6}\b/);
  });

  it('con clave incorrecta no envía nada', async () => {
    const res = await post('login', { username: 'rosa', password: 'otra' });
    expect(res.status).toBe(401);
    expect(enviados).toHaveLength(0);
  });

  it('con el código correcto entrega el token y registra el ingreso', async () => {
    const { body } = await post('login', { username: 'rosa', password: 'clave-rosa' });
    const res = await post('verificar', { desafio: body.desafio, codigo: ultimoCodigo() });
    expect(res.status).toBe(200);
    expect(typeof res.body.token).toBe('string');
    expect(res.body.usuario.username).toBe('rosa');
    const me = await request(e.app).get('/api/auth/me').set('Authorization', `Bearer ${res.body.token}`);
    expect(me.status).toBe(200);
  });

  it('el código sirve una sola vez', async () => {
    const { body } = await post('login', { username: 'rosa', password: 'clave-rosa' });
    const codigo = ultimoCodigo();
    expect((await post('verificar', { desafio: body.desafio, codigo })).status).toBe(200);
    expect((await post('verificar', { desafio: body.desafio, codigo })).status).toBe(401);
  });

  it('un código incorrecto avisa los intentos que quedan y al quinto se anula', async () => {
    const { body } = await post('login', { username: 'rosa', password: 'clave-rosa' });
    const bueno = ultimoCodigo();
    const malo = bueno === '000000' ? '111111' : '000000';
    const primero = await post('verificar', { desafio: body.desafio, codigo: malo });
    expect(primero.status).toBe(401);
    expect(primero.body.error).toBe('Código incorrecto. Le quedan 4 intentos.');
    for (let i = 0; i < 4; i++) await post('verificar', { desafio: body.desafio, codigo: malo });
    const tarde = await post('verificar', { desafio: body.desafio, codigo: bueno });
    expect(tarde.status).toBe(401);
  });

  it('un código vencido no sirve', async () => {
    const { body } = await post('login', { username: 'rosa', password: 'clave-rosa' });
    await e.db.update(codigosVerificacion).set({ expiraEn: sql`now() - interval '1 minute'` });
    const res = await post('verificar', { desafio: body.desafio, codigo: ultimoCodigo() });
    expect(res.status).toBe(401);
  });

  it('un desafío alterado o de otro propósito no sirve', async () => {
    await post('login', { username: 'rosa', password: 'clave-rosa' });
    expect((await post('verificar', { desafio: 'inventado', codigo: ultimoCodigo() })).status).toBe(401);
    const recuperar = await post('recuperar', { username: 'rosa' });
    await e.db.delete(codigosVerificacion);
    expect((await post('verificar', { desafio: recuperar.body.desafio, codigo: '123456' })).status).toBe(401);
  });

  it('pide esperar antes de reenviar y luego envía un código nuevo que anula el anterior', async () => {
    const { body } = await post('login', { username: 'rosa', password: 'clave-rosa' });
    const viejo = ultimoCodigo();
    expect((await post('reenviar', { desafio: body.desafio })).status).toBe(429);
    await e.db.update(codigosVerificacion).set({ creadoEn: sql`now() - interval '1 minute'` });
    const res = await post('reenviar', { desafio: body.desafio });
    expect(res.status).toBe(200);
    expect(enviados).toHaveLength(2);
    const nuevo = ultimoCodigo();
    if (nuevo !== viejo) expect((await post('verificar', { desafio: body.desafio, codigo: viejo })).status).toBe(401);
    expect((await post('verificar', { desafio: body.desafio, codigo: nuevo })).status).toBe(200);
  });

  it('un usuario sin correo entra solo con su clave', async () => {
    const res = await post('login', { username: 'sincorreo', password: 'clave-sin' });
    expect(res.status).toBe(200);
    expect(typeof res.body.token).toBe('string');
    expect(enviados).toHaveLength(0);
  });
});

describe('cambio de clave con código por correo', () => {
  it('cambia la clave con el código y la anterior deja de servir', async () => {
    const pedido = await post('recuperar', { username: 'rosa' });
    expect(pedido.status).toBe(200);
    expect(enviados[0].asunto).toContain('cambiar su clave');
    const res = await post('restablecer', { desafio: pedido.body.desafio, codigo: ultimoCodigo(), nuevaClave: 'clave-nueva-rosa' });
    expect(res.status).toBe(200);
    expect((await post('login', { username: 'rosa', password: 'clave-rosa' })).status).toBe(401);
    expect((await post('login', { username: 'rosa', password: 'clave-nueva-rosa' })).status).toBe(200);
    const filas = await e.db.select().from(bitacora).where(eq(bitacora.operacion, 'CAMBIAR_CLAVE'));
    expect(filas).toHaveLength(1);
    // Se deja la clave como estaba para las demás pruebas.
    await e.db.delete(codigosVerificacion);
    const otra = await post('recuperar', { username: 'rosa' });
    await post('restablecer', { desafio: otra.body.desafio, codigo: ultimoCodigo(), nuevaClave: 'clave-rosa' });
  });

  it('responde igual si el usuario no existe, sin enviar nada', async () => {
    const res = await post('recuperar', { username: 'nadie' });
    expect(res.status).toBe(200);
    expect(res.body.mensaje).toContain('Si el usuario existe');
    expect(enviados).toHaveLength(0);
    const intento = await post('restablecer', { desafio: res.body.desafio, codigo: '123456', nuevaClave: 'otra-clave-1' });
    expect(intento.status).toBe(401);
  });

  it('exige una clave nueva de al menos 8 caracteres', async () => {
    const pedido = await post('recuperar', { username: 'rosa' });
    const res = await post('restablecer', { desafio: pedido.body.desafio, codigo: ultimoCodigo(), nuevaClave: 'corta' });
    expect(res.status).toBe(400);
  });
});

describe('sin correo configurado', () => {
  it('el ingreso no pide código y el cambio de clave avisa que no está disponible', async () => {
    const sin = await crearEntorno({ correo: null });
    const id = await sin.crearUsuario({ username: 'luis', clave: 'clave-luis', rol: 'ADMIN_SISTEMA' });
    await sin.db.update(usuarios).set({ correo: 'luis@ejemplo.pe' }).where(eq(usuarios.id, id));
    const login = await request(sin.app).post('/api/auth/login').send({ username: 'luis', password: 'clave-luis' });
    expect(typeof login.body.token).toBe('string');
    const rec = await request(sin.app).post('/api/auth/recuperar').send({ username: 'luis' });
    expect(rec.status).toBe(503);
    await sin.cerrar();
  });
});

describe('enviador de correo', () => {
  it('en producción sin Brevo no hay enviador; en desarrollo usa la consola', () => {
    expect(crearEnviadorCorreo({ RENDER: 'true' })).toBeNull();
    expect(crearEnviadorCorreo({})).not.toBeNull();
    expect(crearEnviadorCorreo({ RENDER: 'true', BREVO_API_KEY: 'k', CORREO_REMITENTE: 'a@b.pe' })).not.toBeNull();
  });

  it('llama a la API de Brevo con la clave y el remitente', async () => {
    let llamada: { url: string; init: RequestInit } | null = null;
    const falso = (async (url: string, init: RequestInit) => {
      llamada = { url, init };
      return new Response('{}', { status: 201 });
    }) as unknown as typeof fetch;
    await crearEnviadorBrevo('clave-api', 'apunta@ejemplo.pe', falso).enviar({ para: 'x@y.pe', asunto: 'A', texto: 'T', html: '<p>T</p>' });
    expect(llamada!.url).toBe('https://api.brevo.com/v3/smtp/email');
    expect((llamada!.init.headers as Record<string, string>)['api-key']).toBe('clave-api');
    expect(JSON.parse(String(llamada!.init.body))).toMatchObject({ sender: { email: 'apunta@ejemplo.pe' }, to: [{ email: 'x@y.pe' }] });
  });

  it('oculta el correo al mostrarlo', () => {
    expect(ocultarCorreo('bodega.rosa@ejemplo.pe')).toBe('bo***@ejemplo.pe');
  });
});
