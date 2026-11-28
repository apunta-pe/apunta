import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { crearEntorno, type Entorno } from '../../pruebas/entorno.js';
import { clienteCaso1, clienteCaso2, tiendaPan, tiendaRosa } from '../../pruebas/datos.js';

// Reproduce los casos del informe (sección 6.4) de punta a punta a través de la API.

let ahora = '2026-09-01T08:00';
let e: Entorno;
let rosa: string;
let maria: number; // cliente del caso 1 (cuotas)
let juan: number; // cliente del caso 2 (fin de mes)
let refri: number; // producto de S/ 600
let arroz: number; // S/ 5.00 el kg
let gas: number; // S/ 40.00, solo a fin de mes

const api = () => request(e.app);
const comprar = (body: object) => api().post('/api/compras').set('Authorization', rosa).send(body);

beforeAll(async () => {
  e = await crearEntorno({ reloj: () => ahora });
  await e.crearUsuario({ username: 'admin', clave: 'clave-admin', rol: 'ADMIN_SISTEMA' });
  const admin = await e.sesion('admin', 'clave-admin');
  await api().post('/api/tiendas').set('Authorization', admin).send(tiendaRosa).expect(201);
  await api().post('/api/tiendas').set('Authorization', admin).send(tiendaPan).expect(201);
  rosa = await e.sesion('rosa', 'clave-rosa-123');

  const producto = async (p: object) => (await api().post('/api/productos').set('Authorization', rosa).send(p).expect(201)).body.id;
  refri = await producto({ nombre: 'Refrigeradora', unidadMedida: 'unidad', precioContado: '550', precioLista: '600' });
  arroz = await producto({ nombre: 'Arroz extra', unidadMedida: 'kg', precioContado: '4.50', precioLista: '5.00' });
  gas = await producto({ nombre: 'Balón de gas', unidadMedida: 'unidad', precioContado: '38', precioLista: '40', modalidadVenta: 'FIN_MES' });

  const cliente = async (c: object) => (await api().post('/api/clientes').set('Authorization', rosa).send(c).expect(201)).body.id;
  maria = await cliente({ ...clienteCaso1, acceso: { username: 'maria', password: 'clave-maria-1' } });
  juan = await cliente(clienteCaso2);
});

afterAll(() => e.cerrar());

describe('Caso 1: compra en cuotas con gracia total', () => {
  const pedido = () => ({ clienteId: maria, items: [{ productoId: refri, cantidad: 1 }], modalidad: 'CUOTAS', nCuotas: 3 });

  it('simula el cronograma sin guardar la compra', async () => {
    ahora = '2026-09-15T10:30';
    const res = await api().post('/api/compras/simular').set('Authorization', rosa).send(pedido());
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ tea: '0.4257609', tem: '0.0300000', diasGracia: 11, montoCapitalizado: '606.54' });
    expect((await api().get(`/api/compras?clienteId=${maria}`).set('Authorization', rosa)).body).toEqual([]);
  });

  it('registra la compra con el cronograma del informe', async () => {
    const res = await comprar(pedido());
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      fechaHora: '2026-09-15T10:30',
      montoTotal: '600.00',
      fechaCorteCiclo: '2026-09-20',
      fechaPagoCiclo: '2026-09-26',
      diasGracia: 11,
      montoCapitalizado: '606.54',
    });
    const filas = res.body.cuotas.map((q: Record<string, string>) => [q.fechaVencimiento, q.interes, q.amortizacion, q.cuota, q.saldoFinal]);
    expect(filas).toEqual([
      ['2026-10-26', '18.20', '196.23', '214.43', '410.31'],
      ['2026-11-26', '12.31', '202.12', '214.43', '208.19'],
      ['2026-12-26', '6.25', '208.19', '214.44', '0.00'],
    ]);
    expect(res.body.lineas[0]).toMatchObject({ producto: 'Refrigeradora', precioUnitario: '600.00' });
  });

  it('la deuda vigente es el capital financiado', async () => {
    const res = await api().get(`/api/estado-cuenta/${maria}`).set('Authorization', rosa);
    expect(res.body).toMatchObject({ limiteCredito: '2000.00', deudaVigente: '606.54', disponible: '1393.46', tea: '0.4257609' });
  });

  it('la primera cuota aparece en el listado del 26/10 y se paga a tiempo sin mora', async () => {
    ahora = '2026-10-21T08:00';
    const listados = (await api().get(`/api/listados?clienteId=${maria}`).set('Authorization', rosa)).body;
    expect(listados).toHaveLength(1);
    expect(listados[0]).toMatchObject({ fechaCorte: '2026-10-20', fechaPago: '2026-10-26', totalCapital: '196.23', totalInteres: '18.20', total: '214.43' });

    ahora = '2026-10-26T10:00';
    const pago = await api().post('/api/pagos').set('Authorization', rosa).send({ listadoId: listados[0].id, fechaPago: '2026-10-26', monto: '214.43' });
    expect(pago.status).toBe(201);
    expect(pago.body).toMatchObject({ diasMora: 0, interesMora: '0.00', interesCompensatorio: '18.20', capital: '196.23' });

    const cuenta = (await api().get(`/api/estado-cuenta/${maria}`).set('Authorization', rosa)).body;
    expect(cuenta.deudaVigente).toBe('410.31');
  });
});

describe('Caso 2: compras a fin de mes con mora', () => {
  let idListado: number;

  it('registra las dos compras con su interés por días', async () => {
    ahora = '2026-09-15T18:00';
    const a = await comprar({ clienteId: juan, items: [{ productoId: arroz, cantidad: 30 }], modalidad: 'FIN_MES', fechaHora: '2026-09-05T09:00' });
    expect(a.status).toBe(201);
    expect(a.body).toMatchObject({ montoTotal: '150.00', diasGracia: 21, interes: '2.71', fechaPagoCiclo: '2026-09-26' });
    const b = await comprar({ clienteId: juan, items: [{ productoId: arroz, cantidad: 16 }], modalidad: 'FIN_MES' });
    expect(b.body).toMatchObject({ fechaHora: '2026-09-15T18:00', montoTotal: '80.00', diasGracia: 11, interes: '0.76' });
  });

  it('no genera el listado antes del corte', async () => {
    ahora = '2026-09-20T23:00';
    expect((await api().get(`/api/listados?clienteId=${juan}`).set('Authorization', rosa)).body).toEqual([]);
  });

  it('genera el listado del 26/09 después del corte, con las compras ordenadas por fecha', async () => {
    ahora = '2026-09-21T08:00';
    const [l] = (await api().get(`/api/listados?clienteId=${juan}`).set('Authorization', rosa)).body;
    expect(l).toMatchObject({ fechaPago: '2026-09-26', totalCapital: '230.00', totalInteres: '3.47', total: '233.47', estado: 'PENDIENTE' });
    idListado = l.id;
    const det = (await api().get(`/api/listados/${idListado}?fecha=2026-09-26`).set('Authorization', rosa)).body;
    expect(det.items.map((i: { capital: string; interes: string }) => [i.capital, i.interes])).toEqual([
      ['150.00', '2.71'],
      ['80.00', '0.76'],
    ]);
    expect(det.aPagar).toMatchObject({ diasMora: 0, interesMora: '0.00', total: '233.47' });
  });

  it('una compra con fecha de un ciclo ya cerrado se rechaza', async () => {
    const res = await comprar({ clienteId: juan, items: [{ productoId: arroz, cantidad: 1 }], modalidad: 'FIN_MES', fechaHora: '2026-09-10T10:00' });
    expect(res.status).toBe(422);
    expect(res.body.error).toMatch(/ciclo/);
  });

  it('la lista de listados trae la mora a la fecha de hoy', async () => {
    ahora = '2026-10-03T09:00';
    const [l] = (await api().get(`/api/listados?clienteId=${juan}`).set('Authorization', rosa)).body;
    expect(l.aPagar).toEqual({ fecha: '2026-10-03', diasMora: 7, interesMora: '1.79', total: '235.26' });
  });

  it('proyecta la mora al 03/10: 7 días, S/ 1.79, total S/ 235.26', async () => {
    const det = (await api().get(`/api/listados/${idListado}?fecha=2026-10-03`).set('Authorization', rosa)).body;
    expect(det.aPagar).toEqual({ fecha: '2026-10-03', diasMora: 7, interesMora: '1.79', total: '235.26' });
  });

  it('rechaza un pago parcial (RN-14)', async () => {
    ahora = '2026-10-03T12:00';
    const res = await api().post('/api/pagos').set('Authorization', rosa).send({ listadoId: idListado, fechaPago: '2026-10-03', monto: '100.00' });
    expect(res.status).toBe(422);
    expect(res.body.error).toMatch(/235\.26/);
  });

  it('registra el pago con mora e imputa mora, interés y capital (RN-15)', async () => {
    const res = await api().post('/api/pagos').set('Authorization', rosa).send({ listadoId: idListado, fechaPago: '2026-10-03', monto: '235.26' });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ diasMora: 7, interesMora: '1.79', interesCompensatorio: '3.47', capital: '230.00', montoPagado: '235.26' });
    expect((await api().post('/api/pagos').set('Authorization', rosa).send({ listadoId: idListado, fechaPago: '2026-10-03', monto: '235.26' })).status).toBe(409);
    expect((await api().get(`/api/estado-cuenta/${juan}`).set('Authorization', rosa)).body.deudaVigente).toBe('0.00');
  });
});

describe('Caso 3: reglas de validación', () => {
  it('una compra después del corte pasa al ciclo siguiente: pago 26/10, 34 días, S/ 1.18', async () => {
    ahora = '2026-09-22T10:00';
    const res = await comprar({ clienteId: juan, items: [{ productoId: gas, cantidad: 1 }], modalidad: 'FIN_MES' });
    expect(res.body).toMatchObject({ fechaCorteCiclo: '2026-10-20', fechaPagoCiclo: '2026-10-26', diasGracia: 34, interes: '1.18' });
  });

  it('rechaza la compra que supera el límite de crédito (RN-06)', async () => {
    // Límite S/ 1 000 y deuda vigente S/ 40: una compra de S/ 965 excede el disponible.
    const res = await comprar({ clienteId: juan, items: [{ productoId: arroz, cantidad: 193 }], modalidad: 'FIN_MES' });
    expect(res.status).toBe(422);
    expect(res.body.error).toMatch(/crédito disponible.*960\.00/);
  });

  it('rechaza más cuotas que los meses máximos del cliente (RN-07)', async () => {
    const res = await comprar({ clienteId: juan, items: [{ productoId: arroz, cantidad: 2 }], modalidad: 'CUOTAS', nCuotas: 6 });
    expect(res.status).toBe(422);
    expect(res.body.error).toMatch(/máximo en 4 cuotas/);
  });

  it('respeta la modalidad de venta del producto', async () => {
    const res = await comprar({ clienteId: juan, items: [{ productoId: gas, cantidad: 1 }], modalidad: 'CUOTAS', nCuotas: 2 });
    expect(res.status).toBe(422);
    expect(res.body.error).toMatch(/solo se vende a fin de mes/);
  });

  it('rechaza una compra con fecha futura', async () => {
    const res = await comprar({ clienteId: juan, items: [{ productoId: arroz, cantidad: 1 }], modalidad: 'FIN_MES', fechaHora: '2026-12-01T10:00' });
    expect(res.status).toBe(422);
  });

  it('otra tienda no puede ver ni operar los clientes de esta', async () => {
    const trigal = await e.sesion('trigal', 'clave-trigal-123');
    expect((await api().get(`/api/estado-cuenta/${juan}`).set('Authorization', trigal)).status).toBe(404);
    expect((await api().post('/api/compras').set('Authorization', trigal).send({ clienteId: juan, items: [{ productoId: arroz, cantidad: 1 }], modalidad: 'FIN_MES' })).status).toBe(404);
  });
});

describe('Consulta del cliente (mi cuenta)', () => {
  it('el cliente ve su estado de cuenta, sus compras y sus listados', async () => {
    const sesion = await e.sesion('maria', 'clave-maria-1');
    const cuenta = (await api().get('/api/mi-cuenta').set('Authorization', sesion)).body;
    expect(cuenta).toMatchObject({ deudaVigente: '410.31', limiteCredito: '2000.00' });
    expect(cuenta.proximasCuotas[0]).toMatchObject({ fechaVencimiento: '2026-11-26', cuota: '214.43' });
    const compras = (await api().get('/api/mi-cuenta/compras').set('Authorization', sesion)).body;
    expect(compras).toHaveLength(1);
    expect((await api().get('/api/mi-cuenta/listados').set('Authorization', sesion)).body[0].estado).toBe('PAGADO');
  });

  it('no puede ver compras de otro cliente ni usar las rutas de la tienda', async () => {
    const sesion = await e.sesion('maria', 'clave-maria-1');
    const deJuan = (await api().get(`/api/compras?clienteId=${juan}`).set('Authorization', rosa)).body[0].id;
    expect((await api().get(`/api/mi-cuenta/compras/${deJuan}`).set('Authorization', sesion)).status).toBe(404);
    expect((await api().get(`/api/compras?clienteId=${juan}`).set('Authorization', sesion)).status).toBe(403);
  });
});

describe('Bitácora', () => {
  it('registra compras, listados y pagos de la tienda', async () => {
    const ops = (await api().get('/api/bitacora').set('Authorization', rosa)).body.map((b: { operacion: string }) => b.operacion);
    expect(ops).toEqual(expect.arrayContaining(['REGISTRAR_COMPRA', 'GENERAR_LISTADO', 'REGISTRAR_PAGO', 'CREAR']));
  });

  it('una ruta inexistente responde 404', async () => {
    expect((await api().get('/api/no-existe').set('Authorization', rosa)).status).toBe(404);
  });
});
