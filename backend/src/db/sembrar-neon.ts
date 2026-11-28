/**
 * Siembra los datos de demostración en la base publicada:  npm run db:sembrar:neon
 * Pregunta la cadena de Neon y la clave; no las guarda en ningún archivo.
 */
import { createInterface } from 'node:readline';
import { extraerCadena } from './cadena.js';

const consola = createInterface({ input: process.stdin });
const lineas = consola[Symbol.asyncIterator]();
async function preguntar(texto: string): Promise<string> {
  process.stdout.write(`${texto}: `);
  return String((await lineas.next()).value ?? '').trim();
}

const cadena = extraerCadena(await preguntar('1) Pegue la cadena de Neon y presione Enter'));
if (!cadena) {
  console.error('Eso no es una cadena de PostgreSQL: debe contener postgresql://');
  process.exit(1);
}
const clave = await preguntar('2) Invente una clave de 8 caracteres o más y presione Enter');
consola.close();

process.env.DATABASE_URL = cadena;
process.env.CLAVE_DEMO = clave;
console.log(`Conectando a ${new URL(cadena).hostname}…`);
await import('./sembrar.js');
