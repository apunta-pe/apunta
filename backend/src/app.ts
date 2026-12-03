import express from 'express';
import cors from 'cors';
import { eq } from 'drizzle-orm';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import { registrarEnBitacora } from './comun/bitacora.js';
import { crearEnviadorCorreo, type EnviadorCorreo } from './comun/correo.js';
import { manejadorDeErrores } from './comun/errores.js';
import type { BaseDeDatos } from './db/conexion.js';
import { tiendas } from './db/esquema.js';
import { ahoraLima } from './finanzas/fechas.js';
import { crearRutasBitacora, crearRutasCreditos, crearRutasMiCuenta, type Reloj } from './modulos/creditos/creditos.rutas.js';
import { crearRutasAuth, UsuariosDb } from './modulos/auth/index.js';
import { Codigos } from './modulos/auth/codigos.js';
import { crearRutasClientes } from './modulos/clientes/clientes.rutas.js';
import { crearRutasProductos } from './modulos/productos/productos.rutas.js';
import { crearRutasTiendas } from './modulos/tiendas/tiendas.rutas.js';

export interface OpcionesApp {
  /** Fecha y hora actuales en Lima. Las pruebas la reemplazan para fijar el "hoy". */
  reloj?: Reloj;
  /** Intentos de inicio de sesión permitidos por IP cada 15 minutos (contra ataques de fuerza bruta). */
  intentosLogin?: number;
  /**
   * Envío de los códigos por correo. Por defecto, según el entorno (Brevo, la consola en desarrollo
   * o null en producción sin configurar). null apaga la verificación por correo.
   */
  correo?: EnviadorCorreo | null;
}

export function crearApp(db: BaseDeDatos, { reloj = ahoraLima, intentosLogin = 10, correo = crearEnviadorCorreo() }: OpcionesApp = {}) {
  const app = express();

  // Detrás del proxy de Render, para que el límite de intentos use la IP real del cliente.
  app.set('trust proxy', 1);
  // El frontend está en otro dominio (Vercel): se permite leer las respuestas desde otros orígenes.
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

  // Orígenes permitidos: los de FRONTEND_URL (separados por comas) y cualquier puerto de localhost,
  // porque Vite cambia de puerto (5174, 5175…) si el 5173 está ocupado. Sin FRONTEND_URL, todos.
  const permitidos = (process.env.FRONTEND_URL ?? '').split(',').map((o) => o.trim().replace(/\/$/, '')).filter(Boolean);
  app.use(
    cors({
      origin: (origen, listo) => {
        const ok = !origen || !permitidos.length || permitidos.includes(origen) || /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origen);
        listo(null, ok);
      },
    }),
  );
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', servicio: 'apunta-backend' });
  });

  // Límite contra fuerza bruta en todo lo que pide una clave o un código.
  app.use(
    ['/api/auth/login', '/api/auth/verificar', '/api/auth/reenviar', '/api/auth/recuperar', '/api/auth/restablecer'],
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: intentosLogin,
      skipSuccessfulRequests: true,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      message: { error: 'Demasiados intentos fallidos. Espere 15 minutos e intente de nuevo.' },
    }),
  );
  app.use(
    '/api/auth',
    crearRutasAuth(new UsuariosDb(db), {
      codigos: correo ? new Codigos(db, correo) : null,
      alIniciarSesion: (usuario) =>
        registrarEnBitacora(db, { usuario, operacion: 'INICIAR_SESION', entidad: 'usuario', entidadId: usuario.id }),
      alCambiarClave: (usuario) =>
        registrarEnBitacora(db, { usuario, operacion: 'CAMBIAR_CLAVE', entidad: 'usuario', entidadId: usuario.id }),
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
