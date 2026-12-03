import { Router } from 'express';
import { z } from 'zod';
import { ErrorHttp } from '../../comun/errores.js';
import { ocultarCorreo } from '../../comun/correo.js';
import { autenticar } from './auth.middleware.js';
import { abrirSesion, hashearClave, validarCredenciales } from './auth.servicio.js';
import type { Usuario, UsuarioRepositorio, UsuarioSesion } from './auth.tipos.js';
import { firmarDesafio, leerDesafio, type Codigos } from './codigos.js';

const esquemaLogin = z.object({
  username: z.string().trim().min(1, 'Ingrese su usuario'),
  password: z.string().min(1, 'Ingrese su clave'),
});
const esquemaDesafio = z.object({ desafio: z.string().min(1, 'Vuelva a empezar') });
const codigo = z.string().trim().regex(/^\d{6}$/, 'El código tiene 6 dígitos');
const esquemaVerificar = esquemaDesafio.extend({ codigo });
const esquemaRecuperar = z.object({ username: z.string().trim().min(1, 'Ingrese su usuario') });
const esquemaRestablecer = esquemaDesafio.extend({
  codigo,
  nuevaClave: z.string().min(8, 'La clave debe tener al menos 8 caracteres').max(64),
});

function validar<T>(esquema: z.ZodType<T>, cuerpo: unknown): T {
  const d = esquema.safeParse(cuerpo);
  if (!d.success) throw new ErrorHttp(400, d.error.issues[0].message);
  return d.data;
}

export interface OpcionesAuth {
  /** Se llama después de cada inicio de sesión exitoso (p. ej. para la bitácora). */
  alIniciarSesion?: (usuario: UsuarioSesion) => Promise<void>;
  /** Se llama después de restablecer una clave con un código. */
  alCambiarClave?: (usuario: UsuarioSesion) => Promise<void>;
  /** Datos de la tienda del usuario que se devuelven junto con la sesión. */
  tiendaDe?: (usuario: UsuarioSesion) => Promise<{ razonSocial: string; moneda: string } | null>;
  /**
   * Códigos por correo. Sin ellos (producción sin correo configurado) el ingreso no pide código
   * y no se puede restablecer la clave.
   */
  codigos?: Codigos | null;
}

const conCorreo = (u: Usuario) => ({ id: u.id, username: u.username, correo: u.correo! });

export function crearRutasAuth(usuarios: UsuarioRepositorio, { alIniciarSesion, alCambiarClave, tiendaDe, codigos }: OpcionesAuth = {}): Router {
  const router = Router();

  async function entrar(usuario: Usuario) {
    const sesion = abrirSesion(usuario);
    await alIniciarSesion?.(sesion.usuario);
    return { ...sesion, tienda: (await tiendaDe?.(sesion.usuario)) ?? null };
  }

  // POST /api/auth/login  { username, password }
  //   ->  { token, usuario, tienda }                       si el usuario no tiene correo
  //   ->  { requiereCodigo: true, desafio, correo }        si se le envió un código
  router.post('/login', async (req, res) => {
    const d = validar(esquemaLogin, req.body);
    const usuario = await validarCredenciales(usuarios, d.username, d.password);
    if (!codigos || !usuario.correo) {
      res.json(await entrar(usuario));
      return;
    }
    await codigos.enviar(conCorreo(usuario), 'INGRESO');
    res.json({ requiereCodigo: true, desafio: firmarDesafio(usuario.id, 'INGRESO'), correo: ocultarCorreo(usuario.correo) });
  });

  // POST /api/auth/verificar  { desafio, codigo }  ->  { token, usuario, tienda }
  router.post('/verificar', async (req, res) => {
    if (!codigos) throw new ErrorHttp(404, 'La verificación por correo no está activa');
    const d = validar(esquemaVerificar, req.body);
    const id = await codigos.verificar(d.desafio, 'INGRESO', d.codigo);
    const usuario = await usuarios.buscarPorId(id);
    if (!usuario || usuario.estado !== 'ACTIVO') throw new ErrorHttp(401, 'Usuario o clave incorrectos');
    res.json(await entrar(usuario));
  });

  // POST /api/auth/reenviar  { desafio }  ->  { correo }   (otro código de ingreso)
  router.post('/reenviar', async (req, res) => {
    if (!codigos) throw new ErrorHttp(404, 'La verificación por correo no está activa');
    const { desafio } = validar(esquemaDesafio, req.body);
    const { u } = leerDesafio(desafio, 'INGRESO');
    const usuario = await usuarios.buscarPorId(u);
    if (!usuario?.correo || usuario.estado !== 'ACTIVO') throw new ErrorHttp(401, 'La verificación venció. Vuelva a empezar.');
    await codigos.enviar(conCorreo(usuario), 'INGRESO');
    res.json({ correo: ocultarCorreo(usuario.correo) });
  });

  // POST /api/auth/recuperar  { username }  ->  { desafio, mensaje }
  // Responde igual exista o no el usuario, para no revelar quién está registrado.
  router.post('/recuperar', async (req, res) => {
    if (!codigos) throw new ErrorHttp(503, 'El cambio de clave por correo no está disponible. Pida una clave nueva al administrador.');
    const { username } = validar(esquemaRecuperar, req.body);
    const usuario = await usuarios.buscarPorUsername(username);
    const valido = !!usuario?.correo && usuario.estado === 'ACTIVO';
    if (valido) await codigos.enviar(conCorreo(usuario), 'CLAVE');
    res.json({
      desafio: firmarDesafio(valido ? usuario.id : 0, 'CLAVE'),
      mensaje: 'Si el usuario existe y tiene un correo registrado, le enviamos un código de 6 dígitos.',
    });
  });

  // POST /api/auth/restablecer  { desafio, codigo, nuevaClave }  ->  { mensaje }
  router.post('/restablecer', async (req, res) => {
    if (!codigos) throw new ErrorHttp(503, 'El cambio de clave por correo no está disponible.');
    const d = validar(esquemaRestablecer, req.body);
    const id = await codigos.verificar(d.desafio, 'CLAVE', d.codigo);
    const usuario = await usuarios.buscarPorId(id);
    if (!usuario || usuario.estado !== 'ACTIVO') throw new ErrorHttp(401, 'El código es incorrecto o ya venció. Pida uno nuevo.');
    await usuarios.cambiarClave(id, await hashearClave(d.nuevaClave));
    await alCambiarClave?.(abrirSesion(usuario).usuario);
    res.json({ mensaje: 'Su clave fue cambiada. Ya puede ingresar con la nueva clave.' });
  });

  // GET /api/auth/me  ->  datos del usuario de la sesión actual
  router.get('/me', autenticar, async (req, res) => {
    res.json({ usuario: req.usuario, tienda: (await tiendaDe?.(req.usuario!)) ?? null });
  });

  return router;
}
