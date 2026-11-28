import type { Moneda } from './tipos';

const numero = new Intl.NumberFormat('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** S/ 1,234.56 o US$ 1,234.56 */
export function dinero(valor: string | number | null | undefined, moneda: Moneda = 'PEN'): string {
  if (valor === null || valor === undefined || valor === '') return '—';
  return `${moneda === 'USD' ? 'US$' : 'S/'} ${numero.format(Number(valor))}`;
}

/** '2026-09-15' -> '15/09/2026';  '2026-09-15T10:30' -> '15/09/2026 10:30' */
export function fecha(valor: string | null | undefined): string {
  if (!valor) return '—';
  const [f, h] = valor.replace(' ', 'T').split('T');
  const [a, m, d] = f.split('-');
  return h ? `${d}/${m}/${a} ${h.slice(0, 5)}` : `${d}/${m}/${a}`;
}

/** Tasa guardada como fracción ('0.4257609') -> '42.5760900 %' */
export function tasaFraccion(valor: string): string {
  return `${(Number(valor) * 100).toFixed(7)} %`;
}

/** Tasa guardada en porcentaje ('36.0000000') -> '36.0000000 %' */
export function tasaPorcentaje(valor: string): string {
  return `${Number(valor).toFixed(7)} %`;
}

export const nombreModalidad = (m: string) => (m === 'CUOTAS' ? 'En cuotas' : m === 'FIN_MES' ? 'Fin de mes' : 'Ambas');

/** Fecha y hora actuales en Lima, 'AAAA-MM-DDTHH:mm', para inputs datetime-local. */
export function ahoraLima(): string {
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

export const hoyLima = () => ahoraLima().slice(0, 10);

/** Número de serie al estilo del talonario: N.º 001-000123. */
export const serie = (id: number, talonario = 1) => `N.º ${String(talonario).padStart(3, '0')}-${String(id).padStart(6, '0')}`;

/** Estado visible de un listado: pendiente, vencido (pasó su fecha de pago) o pagado. */
export const estadoListado = (l: { estado: string; fechaPago: string }) => (l.estado === 'PENDIENTE' && l.fechaPago < hoyLima() ? 'VENCIDO' : l.estado);
