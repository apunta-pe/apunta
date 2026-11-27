import { eq } from 'drizzle-orm';
import type { BaseDeDatos } from '../../db/conexion.js';
import { clientes, tiendas, usuarios } from '../../db/esquema.js';
import type { Rol, Usuario, UsuarioRepositorio } from './auth.tipos.js';
import { hashearClave } from './auth.servicio.js';

/** Usuarios guardados en la base de datos. */
export class UsuariosDb implements UsuarioRepositorio {
  constructor(private readonly db: BaseDeDatos) {}

  async buscarPorUsername(username: string): Promise<Usuario | null> {
    const [fila] = await this.db
      .select({
        id: usuarios.id,
        username: usuarios.username,
        passwordHash: usuarios.passwordHash,
        rol: usuarios.rol,
        estado: usuarios.estado,
        idTienda: usuarios.tiendaId,
        idCliente: usuarios.clienteId,
        estadoTienda: tiendas.estado,
        estadoCliente: clientes.estado,
      })
      .from(usuarios)
      .leftJoin(tiendas, eq(usuarios.tiendaId, tiendas.id))
      .leftJoin(clientes, eq(usuarios.clienteId, clientes.id))
      .where(eq(usuarios.username, username));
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
    };
  }
}

/** Crea el administrador del sistema si todavía no existe ninguno. */
export async function asegurarAdministrador(db: BaseDeDatos, username: string, clave: string): Promise<void> {
  const [existe] = await db.select({ id: usuarios.id }).from(usuarios).where(eq(usuarios.rol, 'ADMIN_SISTEMA')).limit(1);
  if (existe) return;
  await db.insert(usuarios).values({ username, passwordHash: await hashearClave(clave), rol: 'ADMIN_SISTEMA' });
}
