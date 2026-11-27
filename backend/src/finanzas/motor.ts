/**
 * Motor financiero de Apunta. Módulo puro: no conoce Express ni la base de datos.
 *
 * Convenciones (RN-01): base de 360 días y mes de 30; montos redondeados a 2 decimales
 * (redondeo comercial, la mitad hacia arriba); las tasas se usan con toda su precisión
 * (más de 7 decimales). Las tasas se reciben en porcentaje (36 = 36 %).
 */
import { Decimal } from 'decimal.js';
import {
  anioMes,
  comparar,
  dias360,
  fechaConDia,
  fechaDe,
  sumarMeses,
  type Fecha,
  type FechaHora,
} from './fechas.js';

const D = Decimal.clone({ precision: 40, rounding: Decimal.ROUND_HALF_UP });
export type Dec = Decimal;
export type Valor = Decimal.Value;

export type TipoTasa = 'NOMINAL' | 'EFECTIVA';

export const dec = (v: Valor): Decimal => new D(v);

/** Redondeo monetario a 2 decimales. */
export const r2 = (v: Valor): Decimal => new D(v).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

/** Redondeo de tasas para mostrarlas o guardarlas (7 decimales). */
export const r7 = (v: Valor): Decimal => new D(v).toDecimalPlaces(7, Decimal.ROUND_HALF_UP);

// ---------------------------------------------------------------- tasas

/**
 * TEA (como fracción: 0.36 = 36 %) a partir de la tasa pactada (RN-02).
 * Nominal: TEA = (1 + TNA/m)^m − 1, con m = 360 / días de capitalización.
 */
export function convertirATEA(tipo: TipoTasa, tasaPorcentaje: Valor, capitalizacionDias?: number | null): Decimal {
  const tasa = dec(tasaPorcentaje).div(100);
  if (tipo === 'EFECTIVA') return tasa;
  if (!capitalizacionDias || capitalizacionDias <= 0 || capitalizacionDias > 360) {
    throw new Error('Una tasa nominal necesita días de capitalización entre 1 y 360');
  }
  const m = dec(360).div(capitalizacionDias);
  return tasa.div(m).plus(1).pow(m).minus(1);
}

/** Tasa efectiva para un plazo de `dias` días: (1 + TEA)^(dias/360) − 1. */
export function tasaPorDias(tea: Valor, dias: number): Decimal {
  return dec(tea).plus(1).pow(dec(dias).div(360)).minus(1);
}

/** Tasa efectiva mensual (mes de 30 días). */
export function tem(tea: Valor): Decimal {
  return tasaPorDias(tea, 30);
}

// ---------------------------------------------------------------- ciclo de corte y pago

export interface CondicionesCiclo {
  diaCorte: number;
  horaCorte: string; // 'HH:mm'
  diaPago: number;
}

export interface Ciclo {
  fechaCorte: Fecha;
  fechaPago: Fecha;
}

/** Primer día de pago estrictamente posterior a la fecha de corte (RN-04). */
export function fechaPagoTrasCorte(fechaCorte: Fecha, diaPago: number): Fecha {
  const { anio, mes } = anioMes(fechaCorte);
  const mismoMes = fechaConDia(anio, mes, diaPago);
  return comparar(mismoMes, fechaCorte) > 0 ? mismoMes : sumarMeses(fechaConDia(anio, mes, 1), 1, diaPago);
}

/**
 * Ciclo al que pertenece una compra (RN-03): si su fecha-hora es menor o igual al corte del mes
 * (día y hora de corte), entra a ese ciclo; si es posterior, al del mes siguiente.
 */
export function determinarCiclo(fechaHora: FechaHora, c: CondicionesCiclo): Ciclo {
  const { anio, mes } = anioMes(fechaDe(fechaHora));
  let fechaCorte = fechaConDia(anio, mes, c.diaCorte);
  if (comparar(fechaHora, `${fechaCorte}T${c.horaCorte}`) > 0) {
    fechaCorte = sumarMeses(fechaConDia(anio, mes, 1), 1, c.diaCorte);
  }
  return { fechaCorte, fechaPago: fechaPagoTrasCorte(fechaCorte, c.diaPago) };
}

/** Corte del ciclo cuyo pago vence en `fechaPago` (el último corte anterior a esa fecha). */
export function fechaCorteDePago(fechaPago: Fecha, diaCorte: number): Fecha {
  const { anio, mes } = anioMes(fechaPago);
  const mismoMes = fechaConDia(anio, mes, diaCorte);
  return comparar(mismoMes, fechaPago) < 0 ? mismoMes : sumarMeses(fechaConDia(anio, mes, 1), -1, diaCorte);
}

// ---------------------------------------------------------------- intereses

/** Interés compensatorio de una compra a fin de mes (RN-09): P · [(1 + TEA)^(d/360) − 1]. */
export function interesPorDias(capital: Valor, tea: Valor, dias: number): Decimal {
  return r2(dec(capital).times(tasaPorDias(tea, dias)));
}

/** Capitalización durante la gracia total (RN-10): S = P · (1 + TEA)^(d/360). */
export function capitalizar(capital: Valor, tea: Valor, dias: number): Decimal {
  return r2(dec(capital).times(tasaPorDias(tea, dias).plus(1)));
}

/** Interés moratorio (RN-13): D · [(1 + TEA mora)^(dm/360) − 1]. No se capitaliza. */
export function interesMoratorio(totalVencido: Valor, teaMora: Valor, diasMora: number): Decimal {
  if (diasMora <= 0) return dec(0);
  return r2(dec(totalVencido).times(tasaPorDias(teaMora, diasMora)));
}

// ---------------------------------------------------------------- método francés

export interface Cuota {
  numero: number;
  fechaVencimiento: Fecha;
  saldoInicial: Decimal;
  interes: Decimal;
  amortizacion: Decimal;
  cuota: Decimal;
  saldoFinal: Decimal;
}

/** Cuota constante del método francés vencido: R = S · i / (1 − (1 + i)^−n). */
export function cuotaFrancesa(capital: Valor, tasaPeriodo: Valor, n: number): Decimal {
  const i = dec(tasaPeriodo);
  if (i.isZero()) return r2(dec(capital).div(n));
  return r2(dec(capital).times(i).div(dec(1).minus(i.plus(1).pow(-n))));
}

/**
 * Cronograma por método francés vencido ordinario (RN-11). La primera cuota vence un mes después
 * de `fechaPagoCiclo`; las siguientes, cada mes en el día de pago. La última cuota absorbe el redondeo.
 */
export function cronogramaFrances(capital: Valor, tea: Valor, n: number, fechaPagoCiclo: Fecha, diaPago: number): Cuota[] {
  if (!Number.isInteger(n) || n < 1) throw new Error('El número de cuotas debe ser un entero mayor o igual a 1');
  const i = tem(tea);
  const R = cuotaFrancesa(capital, i, n);
  const cuotas: Cuota[] = [];
  let saldo = r2(capital);
  for (let k = 1; k <= n; k++) {
    const interes = r2(saldo.times(i));
    const amortizacion = k < n ? R.minus(interes) : saldo;
    const cuota = k < n ? R : amortizacion.plus(interes);
    const saldoFinal = saldo.minus(amortizacion);
    cuotas.push({
      numero: k,
      fechaVencimiento: sumarMeses(fechaPagoCiclo, k, diaPago),
      saldoInicial: saldo,
      interes,
      amortizacion,
      cuota,
      saldoFinal,
    });
    saldo = saldoFinal;
  }
  return cuotas;
}

// ---------------------------------------------------------------- compras

export interface CondicionesCredito extends CondicionesCiclo {
  tipoTasa: TipoTasa;
  tasa: Valor; // porcentaje
  capitalizacionDias?: number | null;
}

export interface ResultadoFinMes {
  modalidad: 'FIN_MES';
  ciclo: Ciclo;
  tea: Decimal;
  dias: number;
  capital: Decimal;
  interes: Decimal;
  total: Decimal;
}

export interface ResultadoCuotas {
  modalidad: 'CUOTAS';
  ciclo: Ciclo;
  tea: Decimal;
  dias: number;
  capital: Decimal;
  capitalizado: Decimal;
  cuotas: Cuota[];
}

/** Calcula una compra a fin de mes: ciclo, días hasta el pago e interés (RN-03, RN-09). */
export function calcularCompraFinMes(capital: Valor, fechaHora: FechaHora, c: CondicionesCredito): ResultadoFinMes {
  const ciclo = determinarCiclo(fechaHora, c);
  const tea = convertirATEA(c.tipoTasa, c.tasa, c.capitalizacionDias);
  const dias = dias360(fechaDe(fechaHora), ciclo.fechaPago);
  const cap = r2(capital);
  const interes = interesPorDias(cap, tea, dias);
  return { modalidad: 'FIN_MES', ciclo, tea, dias, capital: cap, interes, total: cap.plus(interes) };
}

/** Calcula una compra en cuotas: gracia total capitalizada y cronograma francés (RN-10, RN-11). */
export function calcularCompraEnCuotas(capital: Valor, n: number, fechaHora: FechaHora, c: CondicionesCredito): ResultadoCuotas {
  const ciclo = determinarCiclo(fechaHora, c);
  const tea = convertirATEA(c.tipoTasa, c.tasa, c.capitalizacionDias);
  const dias = dias360(fechaDe(fechaHora), ciclo.fechaPago);
  const capitalizado = capitalizar(capital, tea, dias);
  const cuotas = cronogramaFrances(capitalizado, tea, n, ciclo.fechaPago, c.diaPago);
  return { modalidad: 'CUOTAS', ciclo, tea, dias, capital: r2(capital), capitalizado, cuotas };
}

// ---------------------------------------------------------------- pagos

export interface Imputacion {
  mora: Decimal;
  interes: Decimal;
  capital: Decimal;
}

/**
 * Distribuye un pago en el orden de prelación (RN-15): mora, interés compensatorio y capital.
 * Como no se aceptan pagos parciales (RN-14), el monto debe cubrir exactamente lo exigido.
 */
export function imputarPago(monto: Valor, deuda: Imputacion): Imputacion {
  const exigido = deuda.mora.plus(deuda.interes).plus(deuda.capital);
  if (!r2(monto).equals(r2(exigido))) {
    throw new Error(`El pago debe ser exactamente ${r2(exigido).toFixed(2)} (no se aceptan pagos parciales)`);
  }
  let resto = r2(monto);
  const aplicar = (parte: Decimal) => {
    const usado = Decimal.min(resto, parte);
    resto = resto.minus(usado);
    return usado;
  };
  return { mora: aplicar(deuda.mora), interes: aplicar(deuda.interes), capital: aplicar(deuda.capital) };
}
