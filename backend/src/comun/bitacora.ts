import type { BaseDeDatos } from '../db/conexion.js';
import { bitacora } from '../db/esquema.js';
import type { UsuarioSesion } from '../modulos/auth/auth.tipos.js';

export interface EventoBitacora {
  usuario?: UsuarioSesion | null;
  tiendaId?: number | null;
  operacion: string; // p. ej. 'CREAR', 'ACTUALIZAR', 'DAR_DE_BAJA', 'INICIAR_SESION'
  entidad: string; // p. ej. 'cliente', 'compra'
  entidadId?: number | null;
  detalle?: Record<string, unknown>;
}

/** Registra una operación en la bitácora (RN-16). Usar dentro de la misma transacción del cambio. */
export async function registrarEnBitacora(db: BaseDeDatos, e: EventoBitacora): Promise<void> {
  await db.insert(bitacora).values({
    usuarioId: e.usuario?.id ?? null,
    tiendaId: e.tiendaId ?? e.usuario?.idTienda ?? null,
    operacion: e.operacion,
    entidad: e.entidad,
    entidadId: e.entidadId ?? null,
    detalle: e.detalle ?? {},
  });
}
