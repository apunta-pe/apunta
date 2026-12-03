/**
 * Esquema de la base de datos (modelo entidad-relación del informe, sección 8).
 *
 * - Montos: numeric(12,2). Tasas en porcentaje: numeric(12,7). Nunca float (RN-01).
 * - Fechas: date en modo texto 'AAAA-MM-DD'. Fecha-hora de compra: texto 'AAAA-MM-DDTHH:mm' (D-08).
 * - Bajas lógicas con la columna `estado` (RN-16).
 */
import { sql } from 'drizzle-orm';
import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/pg-core';

const monto = (nombre: string) => numeric(nombre, { precision: 12, scale: 2 });
const tasa = (nombre: string) => numeric(nombre, { precision: 12, scale: 7 });
const fecha = (nombre: string) => date(nombre, { mode: 'string' });
const estado = () => varchar('estado', { length: 10 }).notNull().default('ACTIVO'); // ACTIVO | INACTIVO
const creadoEn = () => timestamp('creado_en', { mode: 'string' }).notNull().defaultNow();

export const tiendas = pgTable('tiendas', {
  id: serial('id').primaryKey(),
  ruc: varchar('ruc', { length: 11 }).notNull().unique(),
  razonSocial: varchar('razon_social', { length: 150 }).notNull(),
  giro: varchar('giro', { length: 50 }).notNull(),
  direccion: varchar('direccion', { length: 200 }).notNull().default(''),
  telefono: varchar('telefono', { length: 20 }).notNull().default(''),
  moneda: varchar('moneda', { length: 3 }).notNull().default('PEN'), // PEN | USD (D-02)
  estado: estado(),
  creadoEn: creadoEn(),
});

export const clientes = pgTable(
  'clientes',
  {
    id: serial('id').primaryKey(),
    tiendaId: integer('tienda_id').notNull().references(() => tiendas.id),
    nroDocumento: varchar('nro_documento', { length: 8 }).notNull(),
    nombres: varchar('nombres', { length: 80 }).notNull(),
    apellidos: varchar('apellidos', { length: 80 }).notNull(),
    telefono: varchar('telefono', { length: 20 }).notNull().default(''),
    direccion: varchar('direccion', { length: 200 }).notNull().default(''),
    tipoTasa: varchar('tipo_tasa', { length: 8 }).notNull(), // NOMINAL | EFECTIVA
    tasa: tasa('tasa').notNull(),
    capitalizacionDias: integer('capitalizacion_dias'),
    tipoTasaMora: varchar('tipo_tasa_mora', { length: 8 }).notNull(),
    tasaMora: tasa('tasa_mora').notNull(),
    capitalizacionMoraDias: integer('capitalizacion_mora_dias'),
    moneda: varchar('moneda', { length: 3 }).notNull(),
    limiteCredito: monto('limite_credito').notNull(),
    maxMeses: integer('max_meses').notNull(),
    diaCorte: integer('dia_corte').notNull(),
    horaCorte: varchar('hora_corte', { length: 5 }).notNull().default('23:59'),
    diaPago: integer('dia_pago').notNull(),
    pactoCapitalizacion: boolean('pacto_capitalizacion').notNull().default(false), // D-04
    estado: estado(),
    creadoEn: creadoEn(),
  },
  (t) => [uniqueIndex('clientes_tienda_documento').on(t.tiendaId, t.nroDocumento)],
);

export const usuarios = pgTable('usuarios', {
  id: serial('id').primaryKey(),
  username: varchar('username', { length: 30 }).notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  rol: varchar('rol', { length: 15 }).notNull(), // ADMIN_SISTEMA | ADMIN_TIENDA | CLIENTE
  estado: estado(),
  tiendaId: integer('tienda_id').references(() => tiendas.id),
  clienteId: integer('cliente_id').references(() => clientes.id),
  // Correo al que llegan los códigos de verificación y de cambio de clave.
  correo: varchar('correo', { length: 120 }),
  creadoEn: creadoEn(),
});

/**
 * Códigos de un solo uso enviados por correo: verificar un inicio de sesión (INGRESO) o
 * restablecer la clave (CLAVE). Se guarda solo el hash; vencen a los 10 minutos.
 */
export const codigosVerificacion = pgTable('codigos_verificacion', {
  id: serial('id').primaryKey(),
  usuarioId: integer('usuario_id').notNull().references(() => usuarios.id),
  proposito: varchar('proposito', { length: 10 }).notNull(), // INGRESO | CLAVE
  codigoHash: text('codigo_hash').notNull(),
  intentos: integer('intentos').notNull().default(0),
  expiraEn: timestamp('expira_en', { mode: 'string' }).notNull(),
  usadoEn: timestamp('usado_en', { mode: 'string' }),
  creadoEn: creadoEn(),
});

export const productos = pgTable(
  'productos',
  {
    id: serial('id').primaryKey(),
    tiendaId: integer('tienda_id').notNull().references(() => tiendas.id),
    nombre: varchar('nombre', { length: 100 }).notNull(),
    marca: varchar('marca', { length: 100 }).notNull().default(''),
    proveedor: varchar('proveedor', { length: 100 }).notNull().default(''),
    descripcion: varchar('descripcion', { length: 200 }).notNull().default(''),
    unidadMedida: varchar('unidad_medida', { length: 20 }).notNull(),
    imagenUrl: text('imagen_url').notNull().default(''),
    precioContado: monto('precio_contado').notNull(),
    precioLista: monto('precio_lista').notNull(),
    modalidadVenta: varchar('modalidad_venta', { length: 8 }).notNull().default('AMBAS'), // FIN_MES | CUOTAS | AMBAS
    estado: estado(),
    creadoEn: creadoEn(),
  },
  (t) => [index('productos_tienda').on(t.tiendaId)],
);

export const listadosPago = pgTable(
  'listados_pago',
  {
    id: serial('id').primaryKey(),
    clienteId: integer('cliente_id').notNull().references(() => clientes.id),
    fechaCorte: fecha('fecha_corte').notNull(),
    fechaPago: fecha('fecha_pago').notNull(),
    totalCapital: monto('total_capital').notNull(),
    totalInteres: monto('total_interes').notNull(),
    total: monto('total').notNull(),
    estado: varchar('estado', { length: 10 }).notNull().default('PENDIENTE'), // PENDIENTE | PAGADO
    generadoEn: creadoEn(),
  },
  (t) => [uniqueIndex('listados_cliente_pago').on(t.clienteId, t.fechaPago)],
);

export const compras = pgTable(
  'compras',
  {
    id: serial('id').primaryKey(),
    clienteId: integer('cliente_id').notNull().references(() => clientes.id),
    fechaHora: varchar('fecha_hora', { length: 16 }).notNull(), // 'AAAA-MM-DDTHH:mm'
    montoTotal: monto('monto_total').notNull(),
    modalidad: varchar('modalidad', { length: 8 }).notNull(), // FIN_MES | CUOTAS
    nCuotas: integer('n_cuotas').notNull().default(1),
    tea: tasa('tea').notNull(), // fracción con 7 decimales, guardada como referencia
    fechaCorteCiclo: fecha('fecha_corte_ciclo').notNull(),
    fechaPagoCiclo: fecha('fecha_pago_ciclo').notNull(),
    diasGracia: integer('dias_gracia').notNull(),
    interes: monto('interes'), // FIN_MES
    montoCapitalizado: monto('monto_capitalizado'), // CUOTAS
    estado: varchar('estado', { length: 10 }).notNull().default('PENDIENTE'), // PENDIENTE | PAGADA
    creadoEn: creadoEn(),
  },
  (t) => [index('compras_cliente').on(t.clienteId), index('compras_pago').on(t.clienteId, t.fechaPagoCiclo)],
);

export const detallesCompra = pgTable('detalles_compra', {
  id: serial('id').primaryKey(),
  compraId: integer('compra_id').notNull().references(() => compras.id),
  productoId: integer('producto_id').notNull().references(() => productos.id),
  cantidad: numeric('cantidad', { precision: 10, scale: 2 }).notNull(),
  precioUnitario: monto('precio_unitario').notNull(),
  subtotal: monto('subtotal').notNull(),
});

export const cuotas = pgTable(
  'cuotas',
  {
    id: serial('id').primaryKey(),
    compraId: integer('compra_id').notNull().references(() => compras.id),
    numero: integer('numero').notNull(),
    fechaCorte: fecha('fecha_corte').notNull(),
    fechaVencimiento: fecha('fecha_vencimiento').notNull(),
    saldoInicial: monto('saldo_inicial').notNull(),
    interes: monto('interes').notNull(),
    amortizacion: monto('amortizacion').notNull(),
    cuota: monto('cuota').notNull(),
    saldoFinal: monto('saldo_final').notNull(),
    estado: varchar('estado', { length: 10 }).notNull().default('PENDIENTE'), // PENDIENTE | PAGADA
  },
  (t) => [index('cuotas_compra').on(t.compraId), index('cuotas_vencimiento').on(t.fechaVencimiento)],
);

export const detallesListado = pgTable('detalles_listado', {
  id: serial('id').primaryKey(),
  listadoId: integer('listado_id').notNull().references(() => listadosPago.id),
  compraId: integer('compra_id').references(() => compras.id),
  cuotaId: integer('cuota_id').references(() => cuotas.id),
  concepto: varchar('concepto', { length: 120 }).notNull(),
  fecha: varchar('fecha', { length: 16 }).notNull(),
  capital: monto('capital').notNull(),
  interes: monto('interes').notNull(),
});

export const pagos = pgTable('pagos', {
  id: serial('id').primaryKey(),
  listadoId: integer('listado_id').notNull().unique().references(() => listadosPago.id),
  fechaPagoReal: fecha('fecha_pago_real').notNull(),
  diasMora: integer('dias_mora').notNull(),
  interesMora: monto('interes_mora').notNull(),
  interesCompensatorio: monto('interes_compensatorio').notNull(),
  capital: monto('capital').notNull(),
  montoPagado: monto('monto_pagado').notNull(),
  registradoEn: creadoEn(),
});

export const bitacora = pgTable('bitacora', {
  id: serial('id').primaryKey(),
  usuarioId: integer('usuario_id').references(() => usuarios.id),
  tiendaId: integer('tienda_id').references(() => tiendas.id),
  operacion: varchar('operacion', { length: 40 }).notNull(),
  entidad: varchar('entidad', { length: 30 }).notNull(),
  entidadId: integer('entidad_id'),
  detalle: jsonb('detalle').notNull().default(sql`'{}'::jsonb`),
  fechaHora: timestamp('fecha_hora', { mode: 'string' }).notNull().defaultNow(),
});
