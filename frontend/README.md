# Frontend de Apunta

React + Vite + TypeScript, con React Router. Estilos en CSS propio (`src/App.css`), a partir del diseño inicial de Juan.

| Carpeta / archivo | Contenido |
|---|---|
| `src/api.ts` | Cliente HTTP: agrega el token y traduce los errores de la API |
| `src/sesion.tsx` | Sesión del usuario (login, rol, tienda y moneda) |
| `src/componentes/` | Layout con menú por rol, campos con ayuda (`?`), tablas de cronograma, listados y compras |
| `src/paginas/` | Una pantalla por archivo |

La URL de la API se configura en `.env` con `VITE_API_URL` (por defecto `http://localhost:3000`).

```bash
npm install
npm run dev     # http://localhost:5173
npm run build
```
