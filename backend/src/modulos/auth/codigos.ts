/**
 * Códigos de verificación de un solo uso (6 dígitos) enviados por correo.
 *
 * El navegador no recibe el código: recibe un "desafío" (un token firmado que dura 10 minutos y
 * solo dice qué código verificar). El código se guarda como hash, vence a los 10 minutos y
 * admite 5 intentos.
 */
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { and, desc, eq, gt, isNull, sql } from 'drizzle-orm';
import jwt from 'jsonwebtoken';
import { ErrorHttp } from '../../comun/errores.js';
import { correoDeCodigo, type EnviadorCorreo } from '../../comun/correo.js';
import type { BaseDeDatos } from '../../db/conexion.js';
import { codigosVerificacion, usuarios } from '../../db/esquema.js';

export type Proposito = 'INGRESO' | 'CLAVE';

export const MINUTOS_VIGENCIA = 10;
export const MAX_INTENTOS = 5;
const SEGUNDOS_ENTRE_ENVIOS = 30;
const MENSAJE_INVALIDO = 'El código es incorrecto o ya venció. Pida uno nuevo.';

function secreto(): string {
  const s = process.env.JWT_SECRET;
  if (!s) throw new Error('Falta la variable de entorno JWT_SECRET');
  return s;
}

function hashear(codigo: string): string {
  return createHmac('sha256', secreto()).update(codigo).digest('hex');
}

function iguales(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

interface Desafio {
  /** Usuario al que pertenece el código (0 si el usuario no existe: el desafío nunca valida). */
  u: number;
  p: Proposito;
}

export function firmarDesafio(usuarioId: number, proposito: Proposito): string {
  return jwt.sign({ u: usuarioId, p: proposito, t: 'desafio' }, secreto(), { expiresIn: `${MINUTOS_VIGENCIA}m` });
}

export function leerDesafio(desafio: string, proposito: Proposito): Desafio {
  try {
    const d = jwt.verify(desafio, secreto()) as jwt.JwtPayload;
    if (d.t !== 'desafio' || d.p !== proposito || typeof d.u !== 'number') throw new Error();
    return { u: d.u, p: d.p };
  } catch {
    throw new ErrorHttp(401, 'La verificación venció. Vuelva a empezar.');
  }
}

export class Codigos {
  constructor(
    private readonly db: BaseDeDatos,
    private readonly enviador: EnviadorCorreo,
  ) {}

  /** Genera un código nuevo, invalida los anteriores del mismo propósito y lo envía. */
  async enviar(usuario: { id: number; username: string; correo: string }, proposito: Proposito): Promise<void> {
    const [ultimo] = await this.db
      .select({ id: codigosVerificacion.id })
      .from(codigosVerificacion)
      .where(
        and(
          eq(codigosVerificacion.usuarioId, usuario.id),
          eq(codigosVerificacion.proposito, proposito),
          gt(codigosVerificacion.creadoEn, sql`now() - make_interval(secs => ${SEGUNDOS_ENTRE_ENVIOS})`),
        ),
      )
      .limit(1);
    if (ultimo) throw new ErrorHttp(429, `Espere ${SEGUNDOS_ENTRE_ENVIOS} segundos antes de pedir otro código.`);

    const codigo = String(randomInt(0, 1_000_000)).padStart(6, '0');
    await this.db
      .update(codigosVerificacion)
      .set({ usadoEn: sql`now()` })
      .where(and(eq(codigosVerificacion.usuarioId, usuario.id), eq(codigosVerificacion.proposito, proposito), isNull(codigosVerificacion.usadoEn)));
    await this.db.insert(codigosVerificacion).values({
      usuarioId: usuario.id,
      proposito,
      codigoHash: hashear(codigo),
      expiraEn: sql`now() + make_interval(mins => ${MINUTOS_VIGENCIA})`,
    });
    try {
      await this.enviador.enviar({ para: usuario.correo, ...correoDeCodigo(codigo, proposito, usuario.username) });
    } catch (e) {
      console.error('No se pudo enviar el código por correo:', (e as Error).message);
      throw new ErrorHttp(502, 'No se pudo enviar el correo con el código. Intente de nuevo en unos minutos.');
    }
  }

  /** Comprueba el código del desafío y lo marca como usado. Devuelve el id del usuario. */
  async verificar(desafio: string, proposito: Proposito, codigo: string): Promise<number> {
    const { u } = leerDesafio(desafio, proposito);
    const [fila] = await this.db
      .select()
      .from(codigosVerificacion)
      .where(
        and(
          eq(codigosVerificacion.usuarioId, u),
          eq(codigosVerificacion.proposito, proposito),
          isNull(codigosVerificacion.usadoEn),
          gt(codigosVerificacion.expiraEn, sql`now()`),
        ),
      )
      .orderBy(desc(codigosVerificacion.id))
      .limit(1);
    if (!fila || fila.intentos >= MAX_INTENTOS) throw new ErrorHttp(401, MENSAJE_INVALIDO);

    if (!iguales(hashear(codigo.trim()), fila.codigoHash)) {
      const intentos = fila.intentos + 1;
      await this.db.update(codigosVerificacion).set({ intentos }).where(eq(codigosVerificacion.id, fila.id));
      const quedan = MAX_INTENTOS - intentos;
      throw new ErrorHttp(401, quedan > 0 ? `Código incorrecto. Le quedan ${quedan} intento${quedan === 1 ? '' : 's'}.` : MENSAJE_INVALIDO);
    }
    await this.db.update(codigosVerificacion).set({ usadoEn: sql`now()` }).where(eq(codigosVerificacion.id, fila.id));
    return u;
  }
}

/** Usuario activo con su correo, para enviarle un código. */
export async function usuarioConCorreo(db: BaseDeDatos, id: number) {
  const [u] = await db.select({ id: usuarios.id, username: usuarios.username, correo: usuarios.correo }).from(usuarios).where(eq(usuarios.id, id));
  return u?.correo ? { id: u.id, username: u.username, correo: u.correo } : null;
}
