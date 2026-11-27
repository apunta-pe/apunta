import { crearApp } from './app.js';
import { cargarEntorno, conectar } from './db/conexion.js';
import { asegurarAdministrador } from './modulos/auth/index.js';

cargarEntorno();

if (!process.env.JWT_SECRET) {
  console.error('Falta JWT_SECRET. Copie backend/.env.example a backend/.env y complételo.');
  process.exit(1);
}

const PORT = Number(process.env.PORT ?? 3000);
const { db } = await conectar();

// Primer arranque: crea el administrador del sistema con las credenciales del .env.
await asegurarAdministrador(db, process.env.ADMIN_USERNAME ?? 'admin', process.env.ADMIN_PASSWORD ?? 'admin123');

crearApp(db).listen(PORT, () => {
  console.log(`Apunta API escuchando en http://localhost:${PORT}`);
});
