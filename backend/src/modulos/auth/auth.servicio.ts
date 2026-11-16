import bcrypt from 'bcryptjs';
import { ErrorHttp } from '../../comun/errores.js';
import { aSesion, type UsuarioRepositorio, type UsuarioSesion } from './auth.tipos.js';
import { firmarToken } from './jwt.js';

const COSTO_BCRYPT = 10;

// Hash válido de una clave que nadie conoce. Se compara contra él cuando el usuario no existe,
// para que la respuesta tarde lo mismo y no revele qué usuarios están registrados.
const HASH_SEÑUELO = bcrypt.hashSync('usuario-inexistente', COSTO_BCRYPT);

export function hashearClave(clave: string): Promise<string> {
  return bcrypt.hash(clave, COSTO_BCRYPT);
}

export async function iniciarSesion(
  repo: UsuarioRepositorio,
  username: string,
  clave: string,
): Promise<{ token: string; usuario: UsuarioSesion }> {
  const usuario = await repo.buscarPorUsername(username);
  const claveCorrecta = await bcrypt.compare(clave, usuario?.passwordHash ?? HASH_SEÑUELO);

  // Mismo mensaje para usuario inexistente, clave incorrecta o cuenta dada de baja.
  if (!usuario || !claveCorrecta || usuario.estado !== 'ACTIVO') {
    throw new ErrorHttp(401, 'Usuario o clave incorrectos');
  }

  const sesion = aSesion(usuario);
  return { token: firmarToken(sesion), usuario: sesion };
}
