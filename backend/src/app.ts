import express from 'express';
import cors from 'cors';
import { eq } from 'drizzle-orm';
import { registrarEnBitacora } from './comun/bitacora.js';
import { manejadorDeErrores } from './comun/errores.js';
import type { BaseDeDatos } from './db/conexion.js';
import { tiendas } from './db/esquema.js';
import { ahoraLima } from './finanzas/fechas.js';
import { crearRutasBitacora, crearRutasCreditos, crearRutasMiCuenta, type Reloj } from './modulos/creditos/creditos.rutas.js';
import { crearRutasAuth, UsuariosDb } from './modulos/auth/index.js';
import { crearRutasClientes } from './modulos/clientes/clientes.rutas.js';
import { crearRutasProductos } from './modulos/productos/productos.rutas.js';
import { crearRutasTiendas } from './modulos/tiendas/tiendas.rutas.js';

export interface OpcionesApp {
  /** Fecha y hora actuales en Lima. Las pruebas la reemplazan para fijar el "hoy". */
  reloj?: Reloj;
}

export function crearApp(db: BaseDeDatos, { reloj = ahoraLima }: OpcionesApp = {}) {
  const app = express();

  app.use(cors({ origin: process.env.FRONTEND_URL ?? '*' }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', servicio: 'apunta-backend' });
  });

  app.use(
    '/api/auth',
    crearRutasAuth(new UsuariosDb(db), {
      alIniciarSesion: (usuario) =>
        registrarEnBitacora(db, { usuario, operacion: 'INICIAR_SESION', entidad: 'usuario', entidadId: usuario.id }),
      tiendaDe: async (usuario) => {
        if (!usuario.idTienda) return null;
        const [t] = await db.select({ razonSocial: tiendas.razonSocial, moneda: tiendas.moneda }).from(tiendas).where(eq(tiendas.id, usuario.idTienda));
        return t ?? null;
      },
    }),
  );

  app.use('/api/tiendas', crearRutasTiendas(db));
  app.use('/api/productos', crearRutasProductos(db));
  app.use('/api/clientes', crearRutasClientes(db));
  app.use('/api/mi-cuenta', crearRutasMiCuenta(db, reloj));
  app.use('/api/bitacora', crearRutasBitacora(db));
  app.use('/api', crearRutasCreditos(db, reloj));

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Ruta no encontrada' });
  });

  app.use(manejadorDeErrores);
  return app;
}
