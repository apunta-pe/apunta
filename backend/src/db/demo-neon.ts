/**
 * Pone una clave nueva a los usuarios de demostración (rosa, maria, juan) y les asigna un correo,
 * en la base publicada:  npm run db:demo:neon
 *
 * Los correos son alias de uno solo (usuario+rosa@gmail.com, usuario+maria@gmail.com…): Gmail los
 * entrega todos en la misma bandeja, así una sola persona recibe los códigos de la demostración.
 * Pregunta la cadena de Neon, la clave y el correo; no guarda nada en archivos.
 */
import { createInterface } from 'node:readline';
import { eq, inArray } from 'drizzle-orm';
import { hashearClave } from '../modulos/auth/auth.servicio.js';
import { extraerCadena } from './cadena.js';
import { conectar } from './conexion.js';
import { usuarios } from './esquema.js';

const consola = createInterface({ input: process.stdin });
const lineas = consola[Symbol.asyncIterator]();
async function preguntar(texto: string): Promise<string> {
  process.stdout.write(`${texto}: `);
  return String((await lineas.next()).value ?? '').trim();
}

/** usuario@dominio + rosa  ->  usuario+rosa@dominio */
export function alias(correo: string, etiqueta: string): string {
  const [local, dominio] = correo.split('@');
  return `${local.split('+')[0]}+${etiqueta}@${dominio}`;
}

const DEMO = ['rosa', 'maria', 'juan'];

const cadena = extraerCadena(await preguntar('1) Pegue la cadena de Neon y presione Enter'));
if (!cadena) {
  console.error('Eso no es una cadena de PostgreSQL: debe contener postgresql://');
  process.exit(1);
}
const clave = await preguntar('2) Invente la nueva clave para rosa, maria y juan (8 caracteres o más)');
if (clave.length < 8) {
  console.error('La clave debe tener al menos 8 caracteres.');
  process.exit(1);
}
const correo = (await preguntar('3) Su correo de Gmail, donde llegarán los códigos')).toLowerCase();
if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo)) {
  console.error('Ese correo no es válido.');
  process.exit(1);
}
consola.close();

console.log(`Conectando a ${new URL(cadena).hostname}…`);
const { db, cerrar } = await conectar(cadena);
try {
  const hash = await hashearClave(clave);
  const encontrados = await db.select({ username: usuarios.username }).from(usuarios).where(inArray(usuarios.username, DEMO));
  for (const { username } of encontrados) {
    await db.update(usuarios).set({ passwordHash: hash, correo: alias(correo, username) }).where(eq(usuarios.username, username));
    console.log(`  ${username}: clave nueva, códigos a ${alias(correo, username)}`);
  }
  const admins = await db.select({ id: usuarios.id, username: usuarios.username }).from(usuarios).where(eq(usuarios.rol, 'ADMIN_SISTEMA'));
  for (const a of admins) {
    await db.update(usuarios).set({ correo: alias(correo, 'admin') }).where(eq(usuarios.id, a.id));
    console.log(`  ${a.username}: misma clave de antes, códigos a ${alias(correo, 'admin')}`);
  }
  console.log('Listo.');
} finally {
  await cerrar();
}
