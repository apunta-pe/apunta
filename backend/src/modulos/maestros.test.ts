import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { crearEntorno, type Entorno } from '../pruebas/entorno.js';
import { arroz, clienteCaso1, clienteCaso2, tiendaPan, tiendaRosa } from '../pruebas/datos.js';

let e: Entorno;
let admin: string; // cabecera Authorization del administrador del sistema
let rosa: string; // administradora de la Bodega Doña Rosa
let trigal: string; // administrador de la Panadería El Trigal
let idRosa: number;

beforeAll(async () => {
  e = await crearEntorno();
  await e.crearUsuario({ username: 'admin', clave: 'clave-admin', rol: 'ADMIN_SISTEMA' });
  admin = await e.sesion('admin', 'clave-admin');
});

afterAll(() => e.cerrar());

const api = () => request(e.app);

describe('Tiendas (administrador del sistema)', () => {
  it('da de alta una tienda con su administrador', async () => {
    const res = await api().post('/api/tiendas').set('Authorization', admin).send(tiendaRosa);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ ruc: '20123456789', moneda: 'PEN', estado: 'ACTIVO', administrador: 'rosa' });
    idRosa = res.body.id;
    rosa = await e.sesion('rosa', 'clave-rosa-123');

    await api().post('/api/tiendas').set('Authorization', admin).send(tiendaPan).expect(201);
    trigal = await e.sesion('trigal', 'clave-trigal-123');
  });

  it('rechaza un RUC repetido o inválido', async () => {
    const repetido = await api().post('/api/tiendas').set('Authorization', admin).send({ ...tiendaRosa, administrador: { username: 'otro', password: '12345678' } });
    expect(repetido.status).toBe(409);
    const invalido = await api().post('/api/tiendas').set('Authorization', admin).send({ ...tiendaRosa, ruc: '123' });
    expect(invalido.status).toBe(400);
    expect(invalido.body.error).toMatch(/RUC/);
  });

  it('lista las tiendas con su administrador', async () => {
    const res = await api().get('/api/tiendas').set('Authorization', admin);
    expect(res.body.map((t: { administrador: string }) => t.administrador).sort()).toEqual(['rosa', 'trigal']);
  });

  it('solo el administrador del sistema gestiona tiendas', async () => {
    expect((await api().get('/api/tiendas').set('Authorization', rosa)).status).toBe(403);
  });

  it('dar de baja una tienda bloquea el acceso de su administrador', async () => {
    const [t] = (await api().get('/api/tiendas').set('Authorization', admin)).body.filter((x: { ruc: string }) => x.ruc === tiendaPan.ruc);
    await api().patch(`/api/tiendas/${t.id}/estado`).set('Authorization', admin).send({ estado: 'INACTIVO' }).expect(200);
    const login = await api().post('/api/auth/login').send({ username: 'trigal', password: 'clave-trigal-123' });
    expect(login.status).toBe(401);
    await api().patch(`/api/tiendas/${t.id}/estado`).set('Authorization', admin).send({ estado: 'ACTIVO' }).expect(200);
  });
});

describe('Productos (administrador de tienda)', () => {
  let idArroz: number;

  it('registra un producto', async () => {
    const res = await api().post('/api/productos').set('Authorization', rosa).send(arroz);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ nombre: 'Arroz extra', precioContado: '4.50', precioLista: '5.00', modalidadVenta: 'AMBAS' });
    idArroz = res.body.id;
  });

  it('no acepta un precio de lista menor que el de contado', async () => {
    const res = await api().post('/api/productos').set('Authorization', rosa).send({ ...arroz, precioLista: '4.00' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/precio de lista/);
  });

  it('cada tienda solo ve sus productos (RN-17)', async () => {
    expect((await api().get('/api/productos').set('Authorization', trigal)).body).toEqual([]);
    expect((await api().get(`/api/productos/${idArroz}`).set('Authorization', trigal)).status).toBe(404);
  });

  it('da de baja un producto y lo excluye de los activos', async () => {
    await api().patch(`/api/productos/${idArroz}/estado`).set('Authorization', rosa).send({ estado: 'INACTIVO' }).expect(200);
    expect((await api().get('/api/productos?estado=ACTIVO').set('Authorization', rosa)).body).toEqual([]);
    await api().patch(`/api/productos/${idArroz}/estado`).set('Authorization', rosa).send({ estado: 'ACTIVO' }).expect(200);
  });
});

describe('Clientes (administrador de tienda)', () => {
  let idMaria: number;

  it('registra un cliente con tasa nominal y la moneda de la tienda', async () => {
    const res = await api()
      .post('/api/clientes')
      .set('Authorization', rosa)
      .send({ ...clienteCaso1, acceso: { username: 'maria', password: 'clave-maria-1' } });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ tasa: '36.0000000', capitalizacionDias: 30, moneda: 'PEN', usuario: 'maria' });
    idMaria = res.body.id;
  });

  it('el cliente con acceso puede iniciar sesión con su usuario', async () => {
    const res = await api().post('/api/auth/login').send({ username: 'maria', password: 'clave-maria-1' });
    expect(res.status).toBe(200);
    expect(res.body.usuario).toMatchObject({ rol: 'CLIENTE', idCliente: idMaria, idTienda: idRosa });
  });

  it('exige días de capitalización con tasa nominal', async () => {
    const res = await api().post('/api/clientes').set('Authorization', rosa).send({ ...clienteCaso2, tipoTasa: 'NOMINAL' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/capitaliza/);
  });

  it('no repite el DNI dentro de la tienda, pero sí en otra tienda', async () => {
    expect((await api().post('/api/clientes').set('Authorization', rosa).send(clienteCaso1)).status).toBe(409);
    expect((await api().post('/api/clientes').set('Authorization', trigal).send(clienteCaso1)).status).toBe(201);
  });

  it('valida DNI, días y hora de corte', async () => {
    const malos = [{ nroDocumento: '123' }, { diaCorte: 32 }, { horaCorte: '25:00' }, { diaPago: 20 }];
    for (const malo of malos) {
      const res = await api().post('/api/clientes').set('Authorization', rosa).send({ ...clienteCaso2, ...malo });
      expect(res.status, JSON.stringify(malo)).toBe(400);
    }
  });

  it('actualiza las condiciones de crédito', async () => {
    const res = await api().put(`/api/clientes/${idMaria}`).set('Authorization', rosa).send({ ...clienteCaso1, limiteCredito: '2500' });
    expect(res.status).toBe(200);
    expect(res.body.limiteCredito).toBe('2500.00');
  });

  it('cada tienda solo ve sus clientes (RN-17)', async () => {
    expect((await api().get(`/api/clientes/${idMaria}`).set('Authorization', trigal)).status).toBe(404);
    const lista = (await api().get('/api/clientes').set('Authorization', trigal)).body;
    expect(lista).toHaveLength(1);
  });

  it('dar de baja al cliente bloquea su acceso', async () => {
    await api().patch(`/api/clientes/${idMaria}/estado`).set('Authorization', rosa).send({ estado: 'INACTIVO' }).expect(200);
    expect((await api().post('/api/auth/login').send({ username: 'maria', password: 'clave-maria-1' })).status).toBe(401);
    await api().patch(`/api/clientes/${idMaria}/estado`).set('Authorization', rosa).send({ estado: 'ACTIVO' }).expect(200);
  });

  it('un cliente no puede usar la gestión de clientes', async () => {
    const maria = await e.sesion('maria', 'clave-maria-1');
    expect((await api().get('/api/clientes').set('Authorization', maria)).status).toBe(403);
  });
});
