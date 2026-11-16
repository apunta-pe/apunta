import express from 'express';
import cors from 'cors';
import { manejadorDeErrores } from './comun/errores.js';
import { crearRutasAuth, type UsuarioRepositorio } from './modulos/auth/index.js';

export interface Dependencias {
  usuarios: UsuarioRepositorio;
}

export function crearApp(deps: Dependencias) {
  const app = express();

  app.use(cors({ origin: process.env.FRONTEND_URL ?? '*' }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', servicio: 'apunta-backend' });
  });

  app.use('/api/auth', crearRutasAuth(deps.usuarios));
  // Aquí se montan los routers de los demás módulos (tiendas, productos, clientes, compras, listados, pagos).
  // Las rutas protegidas usan: router.use(autenticar, autorizar('ADMIN_TIENDA'))

  app.use(manejadorDeErrores);
  return app;
}
