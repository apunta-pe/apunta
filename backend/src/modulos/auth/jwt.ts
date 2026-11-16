import jwt from 'jsonwebtoken';
import { ROLES, type UsuarioSesion } from './auth.tipos.js';

const DURACION = '8h';

function secreto(): string {
  const s = process.env.JWT_SECRET;
  if (!s) throw new Error('Falta la variable de entorno JWT_SECRET');
  return s;
}

export function firmarToken(sesion: UsuarioSesion): string {
  return jwt.sign(sesion, secreto(), { expiresIn: DURACION });
}

/** Devuelve la sesión del token, o null si es inválido, está vencido o fue alterado. */
export function verificarToken(token: string): UsuarioSesion | null {
  try {
    const p = jwt.verify(token, secreto()) as jwt.JwtPayload;
    if (typeof p.id !== 'number' || typeof p.username !== 'string' || !ROLES.includes(p.rol)) return null;
    return {
      id: p.id,
      username: p.username,
      rol: p.rol,
      idTienda: p.idTienda ?? null,
      idCliente: p.idCliente ?? null,
    };
  } catch {
    return null;
  }
}
