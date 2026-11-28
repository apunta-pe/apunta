/** Tipos de las respuestas de la API (ver docs/api.md). Los montos y tasas llegan como texto. */

export type Rol = 'ADMIN_SISTEMA' | 'ADMIN_TIENDA' | 'CLIENTE';
export type Estado = 'ACTIVO' | 'INACTIVO';
export type TipoTasa = 'NOMINAL' | 'EFECTIVA';
export type Modalidad = 'FIN_MES' | 'CUOTAS';
export type Moneda = 'PEN' | 'USD';

export interface Usuario {
  id: number;
  username: string;
  rol: Rol;
  idTienda: number | null;
  idCliente: number | null;
}

export interface Tienda {
  id: number;
  ruc: string;
  razonSocial: string;
  giro: string;
  direccion: string;
  telefono: string;
  moneda: Moneda;
  estado: Estado;
  administrador: string | null;
}

export interface Producto {
  id: number;
  nombre: string;
  marca: string;
  proveedor: string;
  descripcion: string;
  unidadMedida: string;
  imagenUrl: string;
  precioContado: string;
  precioLista: string;
  modalidadVenta: 'FIN_MES' | 'CUOTAS' | 'AMBAS';
  estado: Estado;
}

export interface Cliente {
  id: number;
  nroDocumento: string;
  nombres: string;
  apellidos: string;
  telefono: string;
  direccion: string;
  tipoTasa: TipoTasa;
  tasa: string;
  capitalizacionDias: number | null;
  tipoTasaMora: TipoTasa;
  tasaMora: string;
  capitalizacionMoraDias: number | null;
  moneda: Moneda;
  limiteCredito: string;
  maxMeses: number;
  diaCorte: number;
  horaCorte: string;
  diaPago: number;
  pactoCapitalizacion: boolean;
  estado: Estado;
  usuario: string | null;
}

export interface EstadoCuenta {
  cliente: { id: number; nombres: string; apellidos: string; nroDocumento: string; moneda: Moneda };
  limiteCredito: string;
  deudaVigente: string;
  disponible: string;
  tea: string;
  teaMora: string;
  diaCorte: number;
  horaCorte: string;
  diaPago: number;
  proximasCuotas: { fechaVencimiento: string; cuota: string; numero: number; compraId: number }[];
}

export interface Cuota {
  numero: number;
  fechaVencimiento: string;
  saldoInicial: string;
  interes: string;
  amortizacion: string;
  cuota: string;
  saldoFinal: string;
  estado?: 'PENDIENTE' | 'PAGADA';
}

export interface LineaCompra {
  productoId: number;
  producto?: string;
  unidadMedida?: string;
  cantidad: string;
  precioUnitario: string;
  subtotal: string;
}

export interface Compra {
  id: number;
  clienteId: number;
  fechaHora: string;
  montoTotal: string;
  modalidad: Modalidad;
  nCuotas: number;
  tea: string;
  fechaCorteCiclo: string;
  fechaPagoCiclo: string;
  diasGracia: number;
  interes: string | null;
  montoCapitalizado: string | null;
  estado: 'PENDIENTE' | 'PAGADA';
  lineas?: LineaCompra[];
  cuotas?: Cuota[];
}

export interface Simulacion {
  modalidad: Modalidad;
  fechaHora: string;
  montoTotal: string;
  tea: string;
  tem?: string;
  fechaCorteCiclo: string;
  fechaPagoCiclo: string;
  diasGracia: number;
  nCuotas: number;
  interes?: string;
  totalAPagar?: string;
  montoCapitalizado?: string;
  cuotas: Cuota[];
  lineas: LineaCompra[];
}

export interface ResumenListado {
  id: number;
  clienteId: number;
  cliente: string;
  fechaCorte: string;
  fechaPago: string;
  totalCapital: string;
  totalInteres: string;
  total: string;
  estado: 'PENDIENTE' | 'PAGADO';
  aPagar?: { fecha: string; diasMora: number; interesMora: string; total: string } | null;
}

export interface Pago {
  id: number;
  listadoId: number;
  fechaPagoReal: string;
  diasMora: number;
  interesMora: string;
  interesCompensatorio: string;
  capital: string;
  montoPagado: string;
}

export interface DetalleListado extends Omit<ResumenListado, 'cliente' | 'aPagar'> {
  cliente: { id: number; nombres: string; apellidos: string; nroDocumento: string; moneda: Moneda };
  items: { id: number; concepto: string; fecha: string; capital: string; interes: string; compraId: number | null; cuotaId: number | null }[];
  pago: Pago | null;
  aPagar: { fecha: string; diasMora: number; interesMora: string; total: string } | null;
}

export interface FilaPago {
  pago: Pago;
  clienteId: number;
  cliente: string;
  fechaPagoPactada: string;
}

export interface EventoBitacora {
  id: number;
  fechaHora: string;
  usuario: string | null;
  operacion: string;
  entidad: string;
  entidadId: number | null;
  detalle: Record<string, unknown>;
}
