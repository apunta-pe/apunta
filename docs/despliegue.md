# Despliegue

Tres servicios gratuitos. El despliegue se hace con el equipo; esta guía es el paso a paso.

| Pieza | Servicio | Qué se configura |
|---|---|---|
| Base de datos | [Neon](https://neon.tech) (PostgreSQL) | Un proyecto `apunta` y su cadena de conexión |
| Backend (API) | [Render](https://render.com) | `render.yaml` en la raíz del repo |
| Frontend | [Vercel](https://vercel.com) | Carpeta `frontend/` y `frontend/vercel.json` |

## 1. Base de datos (Neon)

1. Crear un proyecto en Neon en la región **AWS US East 1 (N. Virginia)**, la misma del backend en `render.yaml`.
2. Copiar la **connection string** (`postgresql://…?sslmode=require`).
3. No hace falta crear tablas: el backend aplica las migraciones de `backend/drizzle/` al arrancar.

## 2. Backend (Render)

1. En Render: **New → Blueprint** y elegir el repo `apunta-pe/apunta`. Render lee `render.yaml`.
2. Completar las variables que pide:
   - `DATABASE_URL`: la cadena de Neon.
   - `FRONTEND_URL`: la URL de Vercel (se completa después del paso 3; mientras, dejar `http://localhost:5173`).
   - `ADMIN_USERNAME` y `ADMIN_PASSWORD`: el administrador del sistema que se crea en el primer arranque. Usar una clave nueva y segura (mínimo 8 caracteres), que no esté en el repositorio; con una clave de ejemplo el servicio no arranca.
   - `JWT_SECRET` lo genera Render.
3. Esperar el despliegue y comprobar `https://<servicio>.onrender.com/api/health` → `{"status":"ok"}`.
4. (Opcional, para la demostración) Cargar los datos de los casos del informe. El plan gratuito de Render no incluye Shell, así que se hace desde la computadora, en PowerShell y dentro de `backend/`, apuntando a la base de Neon:

   ```powershell
   $env:DATABASE_URL = Read-Host "Cadena de Neon"
   $env:CLAVE_DEMO = Read-Host "Clave para los usuarios de demostración"
   npm run db:sembrar
   Remove-Item Env:DATABASE_URL, Env:CLAVE_DEMO
   ```

   Crea los usuarios `rosa`, `maria` y `juan` con la clave que indique en `CLAVE_DEMO` (mínimo 8 caracteres). En una base PostgreSQL es obligatoria, porque las claves de desarrollo están en el repositorio.

El plan gratuito de Render suspende el servicio tras 15 minutos sin uso; la primera petición después tarda unos 30 a 60 segundos. Abrir la aplicación unos minutos antes de exponer.

## 3. Frontend (Vercel)

0. El plan gratuito de Vercel no despliega repositorios privados de una organización: el repo `apunta-pe/apunta` es público.
1. En Vercel: **Add New → Project**, elegir el repo y como **Root Directory** `frontend`.
2. Framework: Vite (lo detecta solo). Variable de entorno: `VITE_API_URL=https://<servicio>.onrender.com`.
3. Desplegar y abrir la URL.
4. Volver a Render y poner esa URL en `FRONTEND_URL` (CORS).

## 4. Verificación después de desplegar

- [ ] `GET /api/health` responde `ok`.
- [ ] Iniciar sesión como administrador del sistema y crear una tienda.
- [ ] Con la tienda: crear un producto y un cliente, registrar una compra en cuotas y revisar el cronograma.
- [ ] Recargar la página en una ruta interna (p. ej. `/clientes`): debe cargar (lo resuelve `vercel.json`).
- [ ] La bitácora muestra las operaciones.

## Requerimientos para usar la aplicación

- Navegador actualizado (Chrome, Edge, Firefox o Safari) en computadora, tableta o celular.
- Conexión a internet. No requiere instalar nada.

## Desarrollo local

Ver el README de la raíz: no requiere PostgreSQL ni Docker (usa PGlite).
