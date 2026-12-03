import type { Request } from 'express';
import { z } from 'zod';
import { ErrorHttp } from './errores.js';

/** Valida datos con un esquema de Zod; si fallan, responde 400 con el primer mensaje. */
export function validar<T extends z.ZodType>(esquema: T, datos: unknown): z.infer<T> {
  const r = esquema.safeParse(datos);
  if (!r.success) {
    const p = r.error.issues[0];
    const campo = p.path.length ? `${p.path.join('.')}: ` : '';
    throw new ErrorHttp(400, `${campo}${p.message}`);
  }
  return r.data;
}

/** Id numérico de la ruta (`/recurso/:id`). */
export function idDeRuta(req: Request, nombre = 'id'): number {
  const id = Number(req.params[nombre]);
  if (!Number.isInteger(id) || id <= 0) throw new ErrorHttp(400, 'Identificador inválido');
  return id;
}

/** Tienda del usuario autenticado (rol ADMIN_TIENDA). */
export function tiendaDe(req: Request): number {
  const id = req.usuario?.idTienda;
  if (!id) throw new ErrorHttp(403, 'El usuario no pertenece a una tienda');
  return id;
}

// ---------------------------------------------------------------- piezas comunes de esquemas

/** Número decimal positivo con hasta `decimales` decimales, recibido como número o texto. */
export const decimal = (decimales: number, mensaje = 'Debe ser un número mayor que cero') =>
  z
    .union([z.number(), z.string()])
    .transform((v) => String(v).trim())
    .refine((v) => new RegExp(`^\\d+(\\.\\d{1,${decimales}})?$`).test(v) && Number(v) > 0, {
      message: `${mensaje} (máximo ${decimales} decimales)`,
    });

export const esquemaEstado = z.object({ estado: z.enum(['ACTIVO', 'INACTIVO'], { message: 'Estado debe ser ACTIVO o INACTIVO' }) });

export const texto = (max: number, mensaje: string) => z.string().trim().min(1, mensaje).max(max, `Máximo ${max} caracteres`);
export const textoOpcional = (max: number) => z.string().trim().max(max, `Máximo ${max} caracteres`).default('');

export const esquemaAcceso = z.object({
  username: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9._-]{4,30}$/, 'El usuario debe tener de 4 a 30 caracteres: letras, números, punto, guion o guion bajo'),
  password: z.string().min(8, 'La clave debe tener al menos 8 caracteres').max(64),
  // Correo al que llegan los códigos de verificación. Opcional para no romper integraciones antiguas.
  correo: z.string().trim().toLowerCase().email('Ingrese un correo válido').max(120).optional(),
});
