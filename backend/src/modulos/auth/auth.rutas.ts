import { Router } from 'express';
import { z } from 'zod';
import { ErrorHttp } from '../../comun/errores.js';
import { autenticar } from './auth.middleware.js';
import { iniciarSesion } from './auth.servicio.js';
import type { UsuarioRepositorio, UsuarioSesion } from './auth.tipos.js';

const esquemaLogin = z.object({
  username: z.string().trim().min(1, 'Ingrese su usuario'),
  password: z.string().min(1, 'Ingrese su clave'),
});

export interface OpcionesAuth {
  /** Se llama después de cada inicio de sesión exitoso (p. ej. para la bitácora). */
  alIniciarSesion?: (usuario: UsuarioSesion) => Promise<void>;
  /** Datos de la tienda del usuario que se devuelven junto con la sesión. */
  tiendaDe?: (usuario: UsuarioSesion) => Promise<{ razonSocial: string; moneda: string } | null>;
}

export function crearRutasAuth(usuarios: UsuarioRepositorio, { alIniciarSesion, tiendaDe }: OpcionesAuth = {}): Router {
  const router = Router();

  // POST /api/auth/login  { username, password }  ->  { token, usuario }
  router.post('/login', async (req, res) => {
    const datos = esquemaLogin.safeParse(req.body);
    if (!datos.success) throw new ErrorHttp(400, datos.error.issues[0].message);
    const sesion = await iniciarSesion(usuarios, datos.data.username, datos.data.password);
    await alIniciarSesion?.(sesion.usuario);
    res.json({ ...sesion, tienda: (await tiendaDe?.(sesion.usuario)) ?? null });
  });

  // GET /api/auth/me  ->  datos del usuario de la sesión actual
  router.get('/me', autenticar, async (req, res) => {
    res.json({ usuario: req.usuario, tienda: (await tiendaDe?.(req.usuario!)) ?? null });
  });

  return router;
}
