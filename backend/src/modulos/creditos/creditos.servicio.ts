/**
 * Servicio de créditos: compras, cronogramas, listados de pago y pagos.
 * Usa el motor financiero puro (`finanzas/`) y guarda los resultados en la base de datos.
 */
import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';
import { registrarEnBitacora } from '../../comun/bitacora.js';
import { ErrorHttp } from '../../comun/errores.js';
import type { BaseDeDatos, Ejecutor } from '../../db/conexion.js';
import { clientes, compras, cuotas, detallesCompra, detallesListado, listadosPago, pagos, productos } from '../../db/esquema.js';
import { comparar, dias360, esFechaHoraValida, esFechaValida, fechaDe, type Fecha, type FechaHora } from '../../finanzas/fechas.js';
import {
  calcularCompraEnCuotas,
  calcularCompraFinMes,
  convertirATEA,
  dec,
  fechaCorteDePago,
  imputarPago,
  interesMoratorio,
  r2,
  r7,
  type CondicionesCredito,
  type ResultadoCuotas,
  type ResultadoFinMes,
  type TipoTasa,
} from '../../finanzas/motor.js';
import type { UsuarioSesion } from '../auth/auth.tipos.js';

export type Modalidad = 'FIN_MES' | 'CUOTAS';
type Cliente = typeof clientes.$inferSelect;

const fmt = (v: { toFixed(n: number): string }) => v.toFixed(2);

// ---------------------------------------------------------------- clientes

export async function obtenerCliente(db: Ejecutor, tiendaId: number, clienteId: number): Promise<Cliente> {
  const [c] = await db.select().from(clientes).where(and(eq(clientes.id, clienteId), eq(clientes.tiendaId, tiendaId)));
  if (!c) throw new ErrorHttp(404, 'Cliente no encontrado');
  return c;
}

export function condicionesDe(c: Cliente): CondicionesCredito {
  return {
    tipoTasa: c.tipoTasa as TipoTasa,
    tasa: c.tasa,
    capitalizacionDias: c.capitalizacionDias,
    diaCorte: c.diaCorte,
    horaCorte: c.horaCorte,
    diaPago: c.diaPago,
  };
}

/** Capital pendiente: compras a fin de mes sin pagar más el capital de las cuotas sin pagar (RN-06). */
export async function deudaVigente(db: Ejecutor, clienteId: number) {
  const [finMes] = await db
    .select({ total: sql<string>`coalesce(sum(${compras.montoTotal}), 0)` })
    .from(compras)
    .where(and(eq(compras.clienteId, clienteId), eq(compras.modalidad, 'FIN_MES'), eq(compras.estado, 'PENDIENTE')));
  const [enCuotas] = await db
    .select({ total: sql<string>`coalesce(sum(${cuotas.amortizacion}), 0)` })
    .from(cuotas)
    .innerJoin(compras, eq(cuotas.compraId, compras.id))
    .where(and(eq(compras.clienteId, clienteId), eq(cuotas.estado, 'PENDIENTE')));
  return r2(dec(finMes.total).plus(enCuotas.total));
}

export async function estadoDeCuenta(db: BaseDeDatos, c: Cliente) {
  const deuda = await deudaVigente(db, c.id);
  const proximas = await db
    .select({ fechaVencimiento: cuotas.fechaVencimiento, cuota: cuotas.cuota, numero: cuotas.numero, compraId: cuotas.compraId })
    .from(cuotas)
    .innerJoin(compras, eq(cuotas.compraId, compras.id))
    .where(and(eq(compras.clienteId, c.id), eq(cuotas.estado, 'PENDIENTE')))
    .orderBy(asc(cuotas.fechaVencimiento))
    .limit(5);
  const disponible = dec(c.limiteCredito).minus(deuda);
  return {
    cliente: { id: c.id, nombres: c.nombres, apellidos: c.apellidos, nroDocumento: c.nroDocumento, moneda: c.moneda },
    limiteCredito: c.limiteCredito,
    deudaVigente: fmt(deuda),
    disponible: fmt(disponible.isNegative() ? dec(0) : disponible),
    tea: r7(convertirATEA(c.tipoTasa as TipoTasa, c.tasa, c.capitalizacionDias)).toFixed(7),
    teaMora: r7(convertirATEA(c.tipoTasaMora as TipoTasa, c.tasaMora, c.capitalizacionMoraDias)).toFixed(7),
    diaCorte: c.diaCorte,
    horaCorte: c.horaCorte,
    diaPago: c.diaPago,
    proximasCuotas: proximas,
  };
}

// ---------------------------------------------------------------- compras

export interface PedidoCompra {
  clienteId: number;
  items: { productoId: number; cantidad: string }[];
  modalidad: Modalidad;
  nCuotas: number;
  fechaHora?: FechaHora;
}

interface Preparado {
  cliente: Cliente;
  fechaHora: FechaHora;
  lineas: { productoId: number; cantidad: string; precioUnitario: string; subtotal: string }[];
  total: string;
  calculo: ResultadoFinMes | ResultadoCuotas;
}

/** Valida el pedido y calcula la compra sin guardarla. */
async function prepararCompra(db: Ejecutor, tiendaId: number, p: PedidoCompra, ahora: FechaHora): Promise<Preparado> {
  const cliente = await obtenerCliente(db, tiendaId, p.clienteId);
  if (cliente.estado !== 'ACTIVO') throw new ErrorHttp(422, 'El cliente está dado de baja');

  const fechaHora = p.fechaHora ?? ahora;
  if (!esFechaHoraValida(fechaHora)) throw new ErrorHttp(400, 'La fecha y hora de la compra debe tener el formato AAAA-MM-DDTHH:mm');
  if (comparar(fechaHora, ahora) > 0) throw new ErrorHttp(422, 'La fecha de la compra no puede ser futura');

  const ids = [...new Set(p.items.map((i) => i.productoId))];
  const encontrados = await db.select().from(productos).where(and(eq(productos.tiendaId, tiendaId), inArray(productos.id, ids)));
  const porId = new Map(encontrados.map((x) => [x.id, x]));

  const lineas = p.items.map((i) => {
    const prod = porId.get(i.productoId);
    if (!prod) throw new ErrorHttp(404, `Producto ${i.productoId} no encontrado`);
    if (prod.estado !== 'ACTIVO') throw new ErrorHttp(422, `El producto "${prod.nombre}" está dado de baja`);
    if (prod.modalidadVenta !== 'AMBAS' && prod.modalidadVenta !== p.modalidad) {
      const permitida = prod.modalidadVenta === 'FIN_MES' ? 'a fin de mes' : 'en cuotas';
      throw new ErrorHttp(422, `El producto "${prod.nombre}" solo se vende ${permitida}`);
    }
    // Las compras a crédito usan el precio de lista (RN-08).
    return { productoId: prod.id, cantidad: i.cantidad, precioUnitario: prod.precioLista, subtotal: fmt(r2(dec(prod.precioLista).times(i.cantidad))) };
  });
  const total = r2(lineas.reduce((s, l) => s.plus(l.subtotal), dec(0)));

  // Límite de crédito (RN-06).
  const deuda = await deudaVigente(db, cliente.id);
  if (deuda.plus(total).greaterThan(cliente.limiteCredito)) {
    const disponible = dec(cliente.limiteCredito).minus(deuda);
    throw new ErrorHttp(422, `La compra (${fmt(total)}) excede el crédito disponible del cliente (${fmt(disponible)})`);
  }

  const cond = condicionesDe(cliente);
  let calculo: ResultadoFinMes | ResultadoCuotas;
  if (p.modalidad === 'CUOTAS') {
    if (p.nCuotas > cliente.maxMeses) throw new ErrorHttp(422, `El cliente puede pagar como máximo en ${cliente.maxMeses} cuotas`);
    if (!cliente.pactoCapitalizacion) {
      throw new ErrorHttp(422, 'El cliente no tiene pactada la capitalización de intereses requerida para comprar en cuotas');
    }
    calculo = calcularCompraEnCuotas(total, p.nCuotas, fechaHora, cond);
  } else {
    calculo = calcularCompraFinMes(total, fechaHora, cond);
  }

  // Una compra no puede entrar a un ciclo cuyo listado de pago ya se emitió.
  const [cerrado] = await db
    .select({ id: listadosPago.id })
    .from(listadosPago)
    .where(and(eq(listadosPago.clienteId, cliente.id), eq(listadosPago.fechaPago, calculo.ciclo.fechaPago)));
  if (cerrado && p.modalidad === 'FIN_MES') {
    throw new ErrorHttp(422, 'El ciclo de esa fecha ya fue cerrado: su listado de pago ya se emitió');
  }

  return { cliente, fechaHora, lineas, total: fmt(total), calculo };
}

function presentarCalculo(prep: Preparado) {
  const c = prep.calculo;
  const base = {
    clienteId: prep.cliente.id,
    fechaHora: prep.fechaHora,
    modalidad: c.modalidad,
    montoTotal: prep.total,
    tea: r7(c.tea).toFixed(7),
    fechaCorteCiclo: c.ciclo.fechaCorte,
    fechaPagoCiclo: c.ciclo.fechaPago,
    diasGracia: c.dias,
    lineas: prep.lineas,
  };
  if (c.modalidad === 'FIN_MES') {
    return { ...base, nCuotas: 1, interes: fmt(c.interes), totalAPagar: fmt(c.total), cuotas: [] };
  }
  return {
    ...base,
    nCuotas: c.cuotas.length,
    montoCapitalizado: fmt(c.capitalizado),
    tem: r7(dec(c.tea).plus(1).pow(dec(30).div(360)).minus(1)).toFixed(7),
    cuotas: c.cuotas.map((q) => ({
      numero: q.numero,
      fechaVencimiento: q.fechaVencimiento,
      saldoInicial: fmt(q.saldoInicial),
      interes: fmt(q.interes),
      amortizacion: fmt(q.amortizacion),
      cuota: fmt(q.cuota),
      saldoFinal: fmt(q.saldoFinal),
    })),
  };
}

export async function simularCompra(db: BaseDeDatos, tiendaId: number, p: PedidoCompra, ahora: FechaHora) {
  return presentarCalculo(await prepararCompra(db, tiendaId, p, ahora));
}

export async function registrarCompra(db: BaseDeDatos, usuario: UsuarioSesion, tiendaId: number, p: PedidoCompra, ahora: FechaHora) {
  const id = await db.transaction(async (tx) => {
    const prep = await prepararCompra(tx, tiendaId, p, ahora);
    const c = prep.calculo;
    const [compra] = await tx
      .insert(compras)
      .values({
        clienteId: prep.cliente.id,
        fechaHora: prep.fechaHora,
        montoTotal: prep.total,
        modalidad: c.modalidad,
        nCuotas: c.modalidad === 'CUOTAS' ? c.cuotas.length : 1,
        tea: r7(c.tea).toFixed(7),
        fechaCorteCiclo: c.ciclo.fechaCorte,
        fechaPagoCiclo: c.ciclo.fechaPago,
        diasGracia: c.dias,
        interes: c.modalidad === 'FIN_MES' ? fmt(c.interes) : null,
        montoCapitalizado: c.modalidad === 'CUOTAS' ? fmt(c.capitalizado) : null,
      })
      .returning({ id: compras.id });
    await tx.insert(detallesCompra).values(prep.lineas.map((l) => ({ ...l, compraId: compra.id })));
    if (c.modalidad === 'CUOTAS') {
      await tx.insert(cuotas).values(
        c.cuotas.map((q) => ({
          compraId: compra.id,
          numero: q.numero,
          fechaCorte: fechaCorteDePago(q.fechaVencimiento, prep.cliente.diaCorte),
          fechaVencimiento: q.fechaVencimiento,
          saldoInicial: fmt(q.saldoInicial),
          interes: fmt(q.interes),
          amortizacion: fmt(q.amortizacion),
          cuota: fmt(q.cuota),
          saldoFinal: fmt(q.saldoFinal),
        })),
      );
    }
    await registrarEnBitacora(tx, {
      usuario,
      operacion: 'REGISTRAR_COMPRA',
      entidad: 'compra',
      entidadId: compra.id,
      detalle: { clienteId: prep.cliente.id, monto: prep.total, modalidad: c.modalidad },
    });
    return compra.id;
  });
  return obtenerCompra(db, tiendaId, id);
}

export async function obtenerCompra(db: BaseDeDatos, tiendaId: number, compraId: number, clienteId?: number) {
  const [fila] = await db
    .select({ compra: compras, tiendaId: clientes.tiendaId })
    .from(compras)
    .innerJoin(clientes, eq(compras.clienteId, clientes.id))
    .where(eq(compras.id, compraId));
  if (!fila || fila.tiendaId !== tiendaId || (clienteId && fila.compra.clienteId !== clienteId)) {
    throw new ErrorHttp(404, 'Compra no encontrada');
  }
  const lineas = await db
    .select({
      productoId: detallesCompra.productoId,
      producto: productos.nombre,
      unidadMedida: productos.unidadMedida,
      cantidad: detallesCompra.cantidad,
      precioUnitario: detallesCompra.precioUnitario,
      subtotal: detallesCompra.subtotal,
    })
    .from(detallesCompra)
    .innerJoin(productos, eq(detallesCompra.productoId, productos.id))
    .where(eq(detallesCompra.compraId, compraId));
  const plan = await db.select().from(cuotas).where(eq(cuotas.compraId, compraId)).orderBy(asc(cuotas.numero));
  return { ...fila.compra, lineas, cuotas: plan };
}

export async function listarCompras(db: BaseDeDatos, clienteId: number) {
  return db.select().from(compras).where(eq(compras.clienteId, clienteId)).orderBy(desc(compras.fechaHora));
}

// ---------------------------------------------------------------- listados de pago

/**
 * Genera los listados de pago cuyos cortes ya pasaron y que todavía no existen (D-03, RN-12).
 * Cada listado reúne las compras a fin de mes del ciclo (con su interés) y las cuotas que vencen
 * en la fecha de pago, ordenadas por fecha.
 */
export async function generarListados(db: BaseDeDatos, cliente: Cliente, ahora: FechaHora): Promise<number> {
  const cortePaso = (fechaCorte: Fecha) => comparar(`${fechaCorte}T${cliente.horaCorte}`, ahora) < 0;

  const comprasFinMes = await db
    .select()
    .from(compras)
    .where(and(eq(compras.clienteId, cliente.id), eq(compras.modalidad, 'FIN_MES'), eq(compras.estado, 'PENDIENTE')));
  const cuotasPendientes = await db
    .select({ cuota: cuotas, fechaHoraCompra: compras.fechaHora, nCuotas: compras.nCuotas })
    .from(cuotas)
    .innerJoin(compras, eq(cuotas.compraId, compras.id))
    .where(and(eq(compras.clienteId, cliente.id), eq(cuotas.estado, 'PENDIENTE')));
  const existentes = new Set(
    (await db.select({ fechaPago: listadosPago.fechaPago }).from(listadosPago).where(eq(listadosPago.clienteId, cliente.id))).map((l) => l.fechaPago),
  );

  // Ciclos con algo que cobrar, cuyo corte ya pasó y sin listado.
  const ciclos = new Map<Fecha, Fecha>(); // fechaPago -> fechaCorte
  for (const c of comprasFinMes) if (cortePaso(c.fechaCorteCiclo)) ciclos.set(c.fechaPagoCiclo, c.fechaCorteCiclo);
  for (const { cuota } of cuotasPendientes) if (cortePaso(cuota.fechaCorte)) ciclos.set(cuota.fechaVencimiento, cuota.fechaCorte);

  let generados = 0;
  for (const [fechaPago, fechaCorte] of [...ciclos].sort(([a], [b]) => comparar(a, b))) {
    if (existentes.has(fechaPago)) continue;
    const items = [
      ...comprasFinMes
        .filter((c) => c.fechaPagoCiclo === fechaPago)
        .map((c) => ({
          compraId: c.id,
          cuotaId: null,
          concepto: `Compra a fin de mes (interés por ${c.diasGracia} días)`,
          fecha: c.fechaHora,
          capital: c.montoTotal,
          interes: c.interes ?? '0.00',
        })),
      ...cuotasPendientes
        .filter(({ cuota }) => cuota.fechaVencimiento === fechaPago)
        .map(({ cuota, fechaHoraCompra, nCuotas }) => ({
          compraId: cuota.compraId,
          cuotaId: cuota.id,
          concepto: `Cuota ${cuota.numero} de ${nCuotas} (compra en cuotas)`,
          fecha: fechaHoraCompra,
          capital: cuota.amortizacion,
          interes: cuota.interes,
        })),
    ].sort((a, b) => comparar(a.fecha, b.fecha));
    if (!items.length) continue;

    const totalCapital = items.reduce((s, i) => s.plus(i.capital), dec(0));
    const totalInteres = items.reduce((s, i) => s.plus(i.interes), dec(0));
    await db.transaction(async (tx) => {
      const [l] = await tx
        .insert(listadosPago)
        .values({ clienteId: cliente.id, fechaCorte, fechaPago, totalCapital: fmt(totalCapital), totalInteres: fmt(totalInteres), total: fmt(totalCapital.plus(totalInteres)) })
        .returning({ id: listadosPago.id });
      await tx.insert(detallesListado).values(items.map((i) => ({ ...i, listadoId: l.id })));
      await registrarEnBitacora(tx, { tiendaId: cliente.tiendaId, operacion: 'GENERAR_LISTADO', entidad: 'listado', entidadId: l.id, detalle: { clienteId: cliente.id, fechaPago } });
    });
    generados++;
  }
  return generados;
}

/**
 * Listados de los clientes indicados. A los pendientes se les agrega `aPagar`: los días de mora,
 * la mora y el total si se pagaran en `fecha` (RN-13), para mostrarlos sin abrir cada listado.
 */
export async function listarListados(db: BaseDeDatos, clienteIds: number[], fecha: Fecha) {
  if (!clienteIds.length) return [];
  const filas = await db
    .select({ listado: listadosPago, cliente: clientes })
    .from(listadosPago)
    .innerJoin(clientes, eq(listadosPago.clienteId, clientes.id))
    .where(inArray(listadosPago.clienteId, clienteIds))
    .orderBy(desc(listadosPago.fechaPago), asc(clientes.apellidos));
  return filas.map(({ listado: l, cliente: c }) => {
    const mora = l.estado === 'PENDIENTE' ? calcularMora(c, l, fecha) : null;
    return {
      id: l.id,
      clienteId: l.clienteId,
      cliente: `${c.nombres} ${c.apellidos}`,
      fechaCorte: l.fechaCorte,
      fechaPago: l.fechaPago,
      totalCapital: l.totalCapital,
      totalInteres: l.totalInteres,
      total: l.total,
      estado: l.estado,
      aPagar: mora ? { fecha, diasMora: mora.diasMora, interesMora: fmt(mora.interesMora), total: fmt(dec(l.total).plus(mora.interesMora)) } : null,
    };
  });
}

/** Mora de un listado si se pagara en `fecha` (RN-13). */
function calcularMora(cliente: Cliente, listado: typeof listadosPago.$inferSelect, fecha: Fecha) {
  const diasMora = Math.max(0, dias360(listado.fechaPago, fecha));
  const teaMora = convertirATEA(cliente.tipoTasaMora as TipoTasa, cliente.tasaMora, cliente.capitalizacionMoraDias);
  const mora = interesMoratorio(listado.total, teaMora, diasMora);
  return { diasMora, interesMora: mora };
}

export async function obtenerListado(db: BaseDeDatos, tiendaId: number, listadoId: number, fecha: Fecha, clienteId?: number) {
  const [fila] = await db
    .select({ listado: listadosPago, cliente: clientes })
    .from(listadosPago)
    .innerJoin(clientes, eq(listadosPago.clienteId, clientes.id))
    .where(eq(listadosPago.id, listadoId));
  if (!fila || fila.cliente.tiendaId !== tiendaId || (clienteId && fila.cliente.id !== clienteId)) {
    throw new ErrorHttp(404, 'Listado de pago no encontrado');
  }
  if (!esFechaValida(fecha)) throw new ErrorHttp(400, 'La fecha debe tener el formato AAAA-MM-DD');
  const items = await db.select().from(detallesListado).where(eq(detallesListado.listadoId, listadoId)).orderBy(asc(detallesListado.fecha));
  const [pago] = await db.select().from(pagos).where(eq(pagos.listadoId, listadoId));

  const { listado, cliente } = fila;
  const proyeccion = pago ? null : calcularMora(cliente, listado, fecha);
  return {
    ...listado,
    cliente: { id: cliente.id, nombres: cliente.nombres, apellidos: cliente.apellidos, nroDocumento: cliente.nroDocumento, moneda: cliente.moneda },
    items,
    pago: pago ?? null,
    // Si aún no se paga: cuánto habría que pagar en la fecha consultada (mora como ítem aparte).
    aPagar: proyeccion
      ? {
          fecha,
          diasMora: proyeccion.diasMora,
          interesMora: fmt(proyeccion.interesMora),
          total: fmt(dec(listado.total).plus(proyeccion.interesMora)),
        }
      : null,
  };
}

// ---------------------------------------------------------------- pagos

export async function registrarPago(
  db: BaseDeDatos,
  usuario: UsuarioSesion,
  tiendaId: number,
  datos: { listadoId: number; fechaPago: Fecha; monto: string },
  ahora: FechaHora,
) {
  if (!esFechaValida(datos.fechaPago)) throw new ErrorHttp(400, 'La fecha de pago debe tener el formato AAAA-MM-DD');
  if (comparar(datos.fechaPago, fechaDe(ahora)) > 0) throw new ErrorHttp(422, 'La fecha de pago no puede ser futura');

  const pagoId = await db.transaction(async (tx) => {
    const [fila] = await tx
      .select({ listado: listadosPago, cliente: clientes })
      .from(listadosPago)
      .innerJoin(clientes, eq(listadosPago.clienteId, clientes.id))
      .where(eq(listadosPago.id, datos.listadoId));
    if (!fila || fila.cliente.tiendaId !== tiendaId) throw new ErrorHttp(404, 'Listado de pago no encontrado');
    const { listado, cliente } = fila;
    if (listado.estado !== 'PENDIENTE') throw new ErrorHttp(409, 'Este listado ya fue pagado');
    if (comparar(datos.fechaPago, listado.fechaCorte) < 0) throw new ErrorHttp(422, 'La fecha de pago no puede ser anterior a la fecha de corte');

    const { diasMora, interesMora } = calcularMora(cliente, listado, datos.fechaPago);
    let imputacion;
    try {
      imputacion = imputarPago(datos.monto, { mora: interesMora, interes: dec(listado.totalInteres), capital: dec(listado.totalCapital) });
    } catch (e) {
      throw new ErrorHttp(422, (e as Error).message);
    }

    const [pago] = await tx
      .insert(pagos)
      .values({
        listadoId: listado.id,
        fechaPagoReal: datos.fechaPago,
        diasMora,
        interesMora: fmt(imputacion.mora),
        interesCompensatorio: fmt(imputacion.interes),
        capital: fmt(imputacion.capital),
        montoPagado: fmt(r2(datos.monto)),
      })
      .returning({ id: pagos.id });

    await tx.update(listadosPago).set({ estado: 'PAGADO' }).where(eq(listadosPago.id, listado.id));
    const items = await tx.select().from(detallesListado).where(eq(detallesListado.listadoId, listado.id));
    const idsCuotas = items.flatMap((i) => (i.cuotaId ? [i.cuotaId] : []));
    const idsComprasFinMes = items.flatMap((i) => (i.compraId && !i.cuotaId ? [i.compraId] : []));
    if (idsCuotas.length) await tx.update(cuotas).set({ estado: 'PAGADA' }).where(inArray(cuotas.id, idsCuotas));
    if (idsComprasFinMes.length) await tx.update(compras).set({ estado: 'PAGADA' }).where(inArray(compras.id, idsComprasFinMes));
    // Una compra en cuotas queda pagada cuando ya no le quedan cuotas pendientes.
    const comprasEnCuotas = [...new Set(items.flatMap((i) => (i.cuotaId && i.compraId ? [i.compraId] : [])))];
    for (const compraId of comprasEnCuotas) {
      const [pend] = await tx.select({ id: cuotas.id }).from(cuotas).where(and(eq(cuotas.compraId, compraId), eq(cuotas.estado, 'PENDIENTE'))).limit(1);
      if (!pend) await tx.update(compras).set({ estado: 'PAGADA' }).where(eq(compras.id, compraId));
    }

    await registrarEnBitacora(tx, {
      usuario,
      operacion: 'REGISTRAR_PAGO',
      entidad: 'pago',
      entidadId: pago.id,
      detalle: { listadoId: listado.id, monto: fmt(r2(datos.monto)), diasMora },
    });
    return pago.id;
  });
  const [pago] = await db.select().from(pagos).where(eq(pagos.id, pagoId));
  return pago;
}

export async function listarPagos(db: BaseDeDatos, clienteIds: number[]) {
  if (!clienteIds.length) return [];
  return db
    .select({
      pago: pagos,
      clienteId: listadosPago.clienteId,
      cliente: sql<string>`${clientes.nombres} || ' ' || ${clientes.apellidos}`,
      fechaPagoPactada: listadosPago.fechaPago,
    })
    .from(pagos)
    .innerJoin(listadosPago, eq(pagos.listadoId, listadosPago.id))
    .innerJoin(clientes, eq(listadosPago.clienteId, clientes.id))
    .where(inArray(listadosPago.clienteId, clienteIds))
    .orderBy(desc(pagos.fechaPagoReal));
}
