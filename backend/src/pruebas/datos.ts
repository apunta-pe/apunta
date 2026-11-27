/** Datos de ejemplo para las pruebas, tomados de los casos del informe. */

export const tiendaRosa = {
  ruc: '20123456789',
  razonSocial: 'Bodega Doña Rosa',
  giro: 'Bodega',
  direccion: 'Av. Los Olivos 123',
  telefono: '987654321',
  moneda: 'PEN',
  administrador: { username: 'rosa', password: 'clave-rosa-123' },
};

export const tiendaPan = {
  ruc: '20987654321',
  razonSocial: 'Panadería El Trigal',
  giro: 'Panadería',
  administrador: { username: 'trigal', password: 'clave-trigal-123' },
};

export const arroz = {
  nombre: 'Arroz extra',
  marca: 'Costeño',
  unidadMedida: 'kg',
  precioContado: '4.50',
  precioLista: '5.00',
};

export const balon = {
  nombre: 'Balón de gas 10 kg',
  marca: 'Solgas',
  unidadMedida: 'unidad',
  precioContado: '55.00',
  precioLista: '60.00',
};

/** Caso 1: TNA 36 % capitalizable cada 30 días, corte día 20 a las 23:59, pago día 26. */
export const clienteCaso1 = {
  nroDocumento: '45678912',
  nombres: 'María',
  apellidos: 'Quispe Rojas',
  tipoTasa: 'NOMINAL',
  tasa: '36',
  capitalizacionDias: 30,
  tipoTasaMora: 'EFECTIVA',
  tasaMora: '48',
  limiteCredito: '2000',
  maxMeses: 6,
  diaCorte: 20,
  horaCorte: '23:59',
  diaPago: 26,
  pactoCapitalizacion: true,
};

/** Caso 2: TEA 36 %, TEA moratoria 48 %, corte día 20, pago día 26. */
export const clienteCaso2 = {
  nroDocumento: '41234567',
  nombres: 'Juan',
  apellidos: 'Pérez Soto',
  tipoTasa: 'EFECTIVA',
  tasa: '36',
  tipoTasaMora: 'EFECTIVA',
  tasaMora: '48',
  limiteCredito: '1000',
  maxMeses: 4,
  diaCorte: 20,
  horaCorte: '23:59',
  diaPago: 26,
  pactoCapitalizacion: true,
};
