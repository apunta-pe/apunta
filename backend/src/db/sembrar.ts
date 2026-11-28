/**
 * Siembra datos de demostración con los casos del informe:  npm run db:sembrar
 *
 * Crea la "Bodega Doña Rosa" con productos, dos clientes (María: caso 1 en cuotas; Juan: caso 2
 * a fin de mes con mora) y sus compras y pagos de septiembre y octubre de 2026.
 * Si la tienda ya existe, no hace nada.
 */
import { eq } from 'drizzle-orm';
import { asegurarAdministrador } from '../modulos/auth/usuarios.db.js';
import { hashearClave } from '../modulos/auth/auth.servicio.js';
import type { UsuarioSesion } from '../modulos/auth/auth.tipos.js';
import { generarListados, registrarCompra, registrarPago } from '../modulos/creditos/creditos.servicio.js';
import { claveDemo } from './claves-demo.js';
import { cargarEntorno, conectar } from './conexion.js';
import { clientes, listadosPago, productos, tiendas, usuarios } from './esquema.js';

cargarEntorno();

// Se comprueba antes de abrir la base de datos, para no dejarla a medio sembrar.
let claves: { rosa: string; maria: string; juan: string };
try {
  claves = { rosa: claveDemo('rosa12345'), maria: claveDemo('maria12345'), juan: claveDemo('juan12345') };
} catch (e) {
  console.error((e as Error).message);
  process.exit(1);
}

let conexion;
try {
  conexion = await conectar();
} catch (e) {
  console.error((e as Error).message);
  process.exit(1);
}
const { db, cerrar } = conexion;
await asegurarAdministrador(db, process.env.ADMIN_USERNAME ?? 'admin', process.env.ADMIN_PASSWORD ?? 'admin123');

const [existe] = await db.select({ id: tiendas.id }).from(tiendas).where(eq(tiendas.ruc, '20123456789'));
if (existe) {
  console.log('Los datos de demostración ya existen.');
  await cerrar();
  process.exit(0);
}

const [tienda] = await db
  .insert(tiendas)
  .values({ ruc: '20123456789', razonSocial: 'Bodega Doña Rosa', giro: 'Bodega', direccion: 'Av. Los Olivos 123, Lima', telefono: '987654321' })
  .returning();
const [rosa] = await db
  .insert(usuarios)
  .values({ username: 'rosa', passwordHash: await hashearClave(claves.rosa), rol: 'ADMIN_TIENDA', tiendaId: tienda.id })
  .returning();
const sesion: UsuarioSesion = { id: rosa.id, username: 'rosa', rol: 'ADMIN_TIENDA', idTienda: tienda.id, idCliente: null };

const prods = await db
  .insert(productos)
  .values([
    { tiendaId: tienda.id, nombre: 'Arroz extra', marca: 'Costeño', unidadMedida: 'kg', precioContado: '4.50', precioLista: '5.00' },
    { tiendaId: tienda.id, nombre: 'Azúcar rubia', marca: 'Cartavio', unidadMedida: 'kg', precioContado: '3.80', precioLista: '4.20' },
    { tiendaId: tienda.id, nombre: 'Aceite vegetal', marca: 'Primor', proveedor: 'Alicorp', unidadMedida: 'litro', precioContado: '9.50', precioLista: '10.50' },
    { tiendaId: tienda.id, nombre: 'Balón de gas 10 kg', marca: 'Solgas', unidadMedida: 'unidad', precioContado: '38.00', precioLista: '40.00', modalidadVenta: 'FIN_MES' },
    { tiendaId: tienda.id, nombre: 'Refrigeradora 250 L', marca: 'Mabe', unidadMedida: 'unidad', precioContado: '550.00', precioLista: '600.00', modalidadVenta: 'CUOTAS' },
  ])
  .returning();
const id = (nombre: string) => prods.find((p) => p.nombre.startsWith(nombre))!.id;

const base = { tiendaId: tienda.id, moneda: 'PEN', diaCorte: 20, horaCorte: '23:59', diaPago: 26, pactoCapitalizacion: true };
const [maria] = await db
  .insert(clientes)
  .values({
    ...base,
    nroDocumento: '45678912',
    nombres: 'María',
    apellidos: 'Quispe Rojas',
    telefono: '912345678',
    tipoTasa: 'NOMINAL',
    tasa: '36',
    capitalizacionDias: 30,
    tipoTasaMora: 'EFECTIVA',
    tasaMora: '48',
    limiteCredito: '2000',
    maxMeses: 6,
  })
  .returning();
const [juan] = await db
  .insert(clientes)
  .values({
    ...base,
    nroDocumento: '41234567',
    nombres: 'Juan',
    apellidos: 'Pérez Soto',
    telefono: '998877665',
    tipoTasa: 'EFECTIVA',
    tasa: '36',
    tipoTasaMora: 'EFECTIVA',
    tasaMora: '48',
    limiteCredito: '1000',
    maxMeses: 4,
  })
  .returning();
await db.insert(usuarios).values([
  { username: 'maria', passwordHash: await hashearClave(claves.maria), rol: 'CLIENTE', tiendaId: tienda.id, clienteId: maria.id },
  { username: 'juan', passwordHash: await hashearClave(claves.juan), rol: 'CLIENTE', tiendaId: tienda.id, clienteId: juan.id },
]);

// Caso 1: refrigeradora de S/ 600 en 3 cuotas el 15/09/2026.
await registrarCompra(db, sesion, tienda.id, { clienteId: maria.id, items: [{ productoId: id('Refrigeradora'), cantidad: '1' }], modalidad: 'CUOTAS', nCuotas: 3, fechaHora: '2026-09-15T10:30' }, '2026-09-15T10:30');
// Caso 2: S/ 150 el 05/09 y S/ 80 el 15/09, a fin de mes.
await registrarCompra(db, sesion, tienda.id, { clienteId: juan.id, items: [{ productoId: id('Arroz'), cantidad: '30' }], modalidad: 'FIN_MES', nCuotas: 1, fechaHora: '2026-09-05T09:00' }, '2026-09-05T09:00');
await registrarCompra(db, sesion, tienda.id, { clienteId: juan.id, items: [{ productoId: id('Arroz'), cantidad: '8' }, { productoId: id('Balón'), cantidad: '1' }], modalidad: 'FIN_MES', nCuotas: 1, fechaHora: '2026-09-15T18:00' }, '2026-09-15T18:00');
// Caso 3: balón de gas el 22/09, después del corte.
await registrarCompra(db, sesion, tienda.id, { clienteId: juan.id, items: [{ productoId: id('Balón'), cantidad: '1' }], modalidad: 'FIN_MES', nCuotas: 1, fechaHora: '2026-09-22T10:00' }, '2026-09-22T10:00');

// Listado del 26/09 de Juan, pagado el 03/10 con 7 días de mora.
await generarListados(db, juan, '2026-09-21T08:00');
const [listado] = await db.select().from(listadosPago).where(eq(listadosPago.clienteId, juan.id));
await registrarPago(db, sesion, tienda.id, { listadoId: listado.id, fechaPago: '2026-10-03', monto: '235.26' }, '2026-10-03T12:00');

console.log('Datos de demostración creados:');
console.log(process.env.CLAVE_DEMO ? '  Usuarios rosa, maria y juan, con la clave de CLAVE_DEMO.' : '  Tienda: rosa / rosa12345   Clientes: maria / maria12345, juan / juan12345');
await cerrar();
