export const ROLES = ['ADMIN_SISTEMA', 'ADMIN_TIENDA', 'CLIENTE'] as const;
export type Rol = (typeof ROLES)[number];

export type EstadoUsuario = 'ACTIVO' | 'INACTIVO';

/** Usuario tal como lo guarda la base de datos. */
export interface Usuario {
  id: number;
  username: string;
  passwordHash: string;
  rol: Rol;
  estado: EstadoUsuario;
  idTienda: number | null;
  idCliente: number | null;
  /** Correo para los códigos de verificación; sin correo, el ingreso no pide código. */
  correo: string | null;
}

/** Datos del usuario que viajan en el token y que la API puede devolver (sin la clave). */
export interface UsuarioSesion {
  id: number;
  username: string;
  rol: Rol;
  idTienda: number | null;
  idCliente: number | null;
}

/**
 * Acceso a los usuarios. El módulo de auth no depende de Prisma: Jeffrey implementa
 * esta interfaz sobre la base de datos y las pruebas usan la versión en memoria.
 */
export interface UsuarioRepositorio {
  buscarPorUsername(username: string): Promise<Usuario | null>;
  buscarPorId(id: number): Promise<Usuario | null>;
  cambiarClave(id: number, passwordHash: string): Promise<void>;
}

export function aSesion(u: Usuario): UsuarioSesion {
  return { id: u.id, username: u.username, rol: u.rol, idTienda: u.idTienda, idCliente: u.idCliente };
}
