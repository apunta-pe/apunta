import { Router } from 'express';
import { z } from 'zod';
import { ErrorHttp } from '../../comun/errores.js';
import { autenticar } from './auth.middleware.js';
import { iniciarSesion } from './auth.servicio.js';
import type { UsuarioRepositorio } from './auth.tipos.js';

const esquemaLogin = z.object({
  username: z.string().trim().min(1, 'Ingrese su usuario'),
  password: z.string().min(1, 'Ingrese su clave'),
});

export function crearRutasAuth(usuarios: UsuarioRepositorio): Router {
  const router = Router();

  // POST /api/auth/login  { username, password }  ->  { token, usuario }
  router.post('/login', async (req, res) => {
    const datos = esquemaLogin.safeParse(req.body);
    if (!datos.success) throw new ErrorHttp(400, datos.error.issues[0].message);
    res.json(await iniciarSesion(usuarios, datos.data.username, datos.data.password));
  });

  // GET /api/auth/me  ->  datos del usuario de la sesión actual
  router.get('/me', autenticar, (req, res) => {
    res.json({ usuario: req.usuario });
  });

  return router;
}
