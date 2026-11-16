import type { Usuario, UsuarioRepositorio } from './auth.tipos.js';

/**
 * Repositorio en memoria para pruebas y para desarrollo local mientras no exista
 * la implementación con Prisma.
 */
export class UsuariosEnMemoria implements UsuarioRepositorio {
  constructor(private readonly usuarios: Usuario[] = []) {}

  async buscarPorUsername(username: string): Promise<Usuario | null> {
    return this.usuarios.find((u) => u.username === username) ?? null;
  }
}
