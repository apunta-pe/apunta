import { crearApp } from './app.js';
import { hashearClave, UsuariosEnMemoria } from './modulos/auth/index.js';

// Carga el .env en local. En producción (Render) las variables vienen del entorno.
try {
  process.loadEnvFile();
} catch {
  // Sin archivo .env: se usan las variables del entorno.
}

const PORT = Number(process.env.PORT ?? 3000);

// Mientras no exista el repositorio de usuarios con Prisma, se arranca con un único
// administrador del sistema definido en el .env (ADMIN_USERNAME y ADMIN_PASSWORD).
const usuarios = new UsuariosEnMemoria([
  {
    id: 1,
    username: process.env.ADMIN_USERNAME ?? 'admin',
    passwordHash: await hashearClave(process.env.ADMIN_PASSWORD ?? 'admin123'),
    rol: 'ADMIN_SISTEMA',
    estado: 'ACTIVO',
    idTienda: null,
    idCliente: null,
  },
]);

crearApp({ usuarios }).listen(PORT, () => {
  console.log(`Apunta API escuchando en http://localhost:${PORT}`);
});
