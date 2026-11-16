import type { RequestHandler } from 'express';
import { ErrorHttp } from '../../comun/errores.js';
import type { Rol, UsuarioSesion } from './auth.tipos.js';
import { verificarToken } from './jwt.js';

declare global {
  namespace Express {
    interface Request {
      /** Usuario autenticado. Lo llena `autenticar`. */
      usuario?: UsuarioSesion;
    }
  }
}

/** Exige un token válido en `Authorization: Bearer <token>`. */
export const autenticar: RequestHandler = (req, _res, next) => {
  const [tipo, token] = (req.headers.authorization ?? '').split(' ');
  const sesion = tipo === 'Bearer' && token ? verificarToken(token) : null;
  if (!sesion) throw new ErrorHttp(401, 'Sesión no válida o vencida');
  req.usuario = sesion;
  next();
};

/** Exige que el usuario autenticado tenga alguno de los roles indicados. Usar después de `autenticar`. */
export function autorizar(...roles: Rol[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.usuario) throw new ErrorHttp(401, 'Sesión no válida o vencida');
    if (!roles.includes(req.usuario.rol)) throw new ErrorHttp(403, 'No tiene permiso para esta operación');
    next();
  };
}
