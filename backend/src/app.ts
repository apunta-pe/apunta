import express from 'express';
import cors from 'cors';
import { registrarEnBitacora } from './comun/bitacora.js';
import { manejadorDeErrores } from './comun/errores.js';
import type { BaseDeDatos } from './db/conexion.js';
import { crearRutasAuth, UsuariosDb } from './modulos/auth/index.js';
import { crearRutasClientes } from './modulos/clientes/clientes.rutas.js';
import { crearRutasProductos } from './modulos/productos/productos.rutas.js';
import { crearRutasTiendas } from './modulos/tiendas/tiendas.rutas.js';

export function crearApp(db: BaseDeDatos) {
  const app = express();

  app.use(cors({ origin: process.env.FRONTEND_URL ?? '*' }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', servicio: 'apunta-backend' });
  });

  app.use(
    '/api/auth',
    crearRutasAuth(new UsuariosDb(db), (usuario) =>
      registrarEnBitacora(db, { usuario, operacion: 'INICIAR_SESION', entidad: 'usuario', entidadId: usuario.id }),
    ),
  );

  app.use('/api/tiendas', crearRutasTiendas(db));
  app.use('/api/productos', crearRutasProductos(db));
  app.use('/api/clientes', crearRutasClientes(db));

  app.use(manejadorDeErrores);
  return app;
}
