/**
 * Fechas de calendario sin zona horaria.
 *
 * Una fecha es un texto 'AAAA-MM-DD' y una fecha-hora un texto 'AAAA-MM-DDTHH:mm', ambos en hora
 * de Lima. Trabajar con textos evita los corrimientos de un día que produce `Date` al cambiar de
 * zona horaria entre el navegador, el servidor y la base de datos.
 */

export type Fecha = string; // 'AAAA-MM-DD'
export type FechaHora = string; // 'AAAA-MM-DDTHH:mm'

const RE_FECHA = /^(\d{4})-(\d{2})-(\d{2})$/;
const RE_FECHA_HORA = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})$/;
const RE_HORA = /^([01]\d|2[0-3]):([0-5]\d)$/;

interface Partes {
  a: number;
  m: number;
  d: number;
}

function partes(f: Fecha): Partes {
  const r = RE_FECHA.exec(f);
  if (!r) throw new Error(`Fecha inválida: ${f}`);
  return { a: Number(r[1]), m: Number(r[2]), d: Number(r[3]) };
}

function formatear({ a, m, d }: Partes): Fecha {
  return `${String(a).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export function esFechaValida(f: string): boolean {
  const r = RE_FECHA.exec(f);
  if (!r) return false;
  const m = Number(r[2]);
  const d = Number(r[3]);
  return m >= 1 && m <= 12 && d >= 1 && d <= ultimoDiaDelMes(Number(r[1]), m);
}

export function esFechaHoraValida(fh: string): boolean {
  const r = RE_FECHA_HORA.exec(fh);
  return !!r && esFechaValida(r[1]) && RE_HORA.test(`${r[2]}:${r[3]}`);
}

export function esHoraValida(h: string): boolean {
  return RE_HORA.test(h);
}

export function ultimoDiaDelMes(anio: number, mes: number): number {
  return new Date(Date.UTC(anio, mes, 0)).getUTCDate();
}

/** Fecha del mes indicado con el día pedido; si el mes no tiene ese día, usa el último (RN-05). */
export function fechaConDia(anio: number, mes: number, dia: number): Fecha {
  return formatear({ a: anio, m: mes, d: Math.min(dia, ultimoDiaDelMes(anio, mes)) });
}

/** Suma meses a un año-mes, devolviendo el nuevo año y mes. */
function moverMes(anio: number, mes: number, meses: number): { anio: number; mes: number } {
  const total = anio * 12 + (mes - 1) + meses;
  return { anio: Math.floor(total / 12), mes: (total % 12) + 1 };
}

/** La fecha `meses` meses después, conservando `dia` (ajustado al fin de mes si hace falta). */
export function sumarMeses(f: Fecha, meses: number, dia?: number): Fecha {
  const p = partes(f);
  const { anio, mes } = moverMes(p.a, p.m, meses);
  return fechaConDia(anio, mes, dia ?? p.d);
}

export function fechaDe(fh: FechaHora): Fecha {
  return fh.slice(0, 10);
}

/**
 * Días entre dos fechas con la convención 30/360 europea (30E/360): todos los meses cuentan
 * 30 días y el día 31 se trata como 30. Es la base de 360 días y mes comercial de 30 días que
 * exige el enunciado (decisión D-01).
 */
export function dias360(desde: Fecha, hasta: Fecha): number {
  const x = partes(desde);
  const y = partes(hasta);
  const d1 = Math.min(x.d, 30);
  const d2 = Math.min(y.d, 30);
  return (y.a - x.a) * 360 + (y.m - x.m) * 30 + (d2 - d1);
}

/** Compara dos fechas o fechas-hora del mismo formato. */
export function comparar(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Fecha y hora actuales en Lima, en formato 'AAAA-MM-DDTHH:mm'. */
export function ahoraLima(): FechaHora {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Lima',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(new Date())
      .map((x) => [x.type, x.value]),
  );
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

export function hoyLima(): Fecha {
  return fechaDe(ahoraLima());
}

export function anioMes(f: Fecha): { anio: number; mes: number } {
  const p = partes(f);
  return { anio: p.a, mes: p.m };
}
