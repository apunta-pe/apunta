import { eq, type SQL } from 'drizzle-orm';
import type { BaseDeDatos } from '../../db/conexion.js';
import { clientes, tiendas, usuarios } from '../../db/esquema.js';
import type { Rol, Usuario, UsuarioRepositorio } from './auth.tipos.js';
import { hashearClave } from './auth.servicio.js';

/** Usuarios guardados en la base de datos. */
export class UsuariosDb implements UsuarioRepositorio {
  constructor(private readonly db: BaseDeDatos) {}

  async buscarPorUsername(username: string): Promise<Usuario | null> {
    return this.buscar(eq(usuarios.username, username));
  }

  async buscarPorId(id: number): Promise<Usuario | null> {
    return this.buscar(eq(usuarios.id, id));
  }

  async cambiarClave(id: number, passwordHash: string): Promise<void> {
    await this.db.update(usuarios).set({ passwordHash }).where(eq(usuarios.id, id));
  }

  private async buscar(condicion: SQL): Promise<Usuario | null> {
    const [fila] = await this.db
      .select({
        id: usuarios.id,
        username: usuarios.username,
        passwordHash: usuarios.passwordHash,
        rol: usuarios.rol,
        estado: usuarios.estado,
        idTienda: usuarios.tiendaId,
        idCliente: usuarios.clienteId,
        correo: usuarios.correo,
        estadoTienda: tiendas.estado,
        estadoCliente: clientes.estado,
      })
      .from(usuarios)
      .leftJoin(tiendas, eq(usuarios.tiendaId, tiendas.id))
      .leftJoin(clientes, eq(usuarios.clienteId, clientes.id))
      .where(condicion);
    if (!fila) return null;

    // Si la tienda o el cliente fueron dados de baja, el usuario tampoco puede entrar.
    const activo = fila.estado === 'ACTIVO' && fila.estadoTienda !== 'INACTIVO' && fila.estadoCliente !== 'INACTIVO';
    return {
      id: fila.id,
      username: fila.username,
      passwordHash: fila.passwordHash,
      rol: fila.rol as Rol,
      estado: activo ? 'ACTIVO' : 'INACTIVO',
      idTienda: fila.idTienda,
      idCliente: fila.idCliente,
      correo: fila.correo,
    };
  }
}

/**
 * Crea el administrador del sistema si todavía no existe ninguno. Si se indica un correo
 * (ADMIN_CORREO), se le asigna, para que reciba los códigos de verificación.
 */
export async function asegurarAdministrador(db: BaseDeDatos, username: string, clave: string, correo?: string): Promise<void> {
  const [existe] = await db.select({ id: usuarios.id }).from(usuarios).where(eq(usuarios.rol, 'ADMIN_SISTEMA')).limit(1);
  const correoLimpio = correo?.trim() || null;
  if (existe) {
    if (correoLimpio) await db.update(usuarios).set({ correo: correoLimpio }).where(eq(usuarios.id, existe.id));
    return;
  }
  await db.insert(usuarios).values({ username, passwordHash: await hashearClave(clave), rol: 'ADMIN_SISTEMA', correo: correoLimpio });
}
