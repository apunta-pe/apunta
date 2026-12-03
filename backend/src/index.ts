import { createServer } from 'node:net';
import { crearApp } from './app.js';
import { crearEnviadorCorreo } from './comun/correo.js';
import { problemasDeProduccion } from './comun/entorno.js';
import { cargarEntorno, conectar } from './db/conexion.js';
import { asegurarAdministrador } from './modulos/auth/index.js';

cargarEntorno();

if (!process.env.JWT_SECRET) {
  console.error('Falta JWT_SECRET. Copie backend/.env.example a backend/.env y complételo.');
  process.exit(1);
}

const problemas = problemasDeProduccion(process.env);
if (problemas.length) {
  for (const problema of problemas) console.error(problema);
  process.exit(1);
}

const PORT = Number(process.env.PORT ?? 3000);

// Si el puerto está ocupado (otro backend encendido), se sale antes de abrir la base de datos.
await new Promise<void>((ok) => {
  const prueba = createServer()
    .once('error', () => {
      console.error(`El puerto ${PORT} ya está en uso: probablemente el backend ya está corriendo en otra terminal.`);
      process.exit(1);
    })
    .once('listening', () => prueba.close(() => ok()))
    .listen(PORT);
});

let conexion;
try {
  conexion = await conectar();
} catch (e) {
  console.error((e as Error).message);
  process.exit(1);
}
const { db, cerrar } = conexion;

// Cierre ordenado con Ctrl + C: PGlite guarda sus datos y suelta el candado.
for (const senal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(senal, () => {
    void cerrar().finally(() => process.exit(0));
  });
}

// Primer arranque: crea el administrador del sistema con las credenciales del .env.
await asegurarAdministrador(db, process.env.ADMIN_USERNAME ?? 'admin', process.env.ADMIN_PASSWORD ?? 'admin123', process.env.ADMIN_CORREO);

const correo = crearEnviadorCorreo();
if (!correo) console.warn('Correo sin configurar (BREVO_API_KEY y CORREO_REMITENTE): el ingreso no pedirá código.');

crearApp(db, { correo }).listen(PORT, () => {
  console.log(`Apunta API escuchando en http://localhost:${PORT}`);
});
