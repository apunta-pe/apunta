# API de Apunta

Base: `http://localhost:3000/api` en local. Todas las respuestas son JSON; los errores tienen la forma `{ "error": "mensaje" }`.

## Autenticación

### `POST /api/auth/login`

Cuerpo:

```json
{ "username": "bodega", "password": "su-clave" }
```

Respuesta `200`:

```json
{
  "token": "eyJhbGciOi...",
  "usuario": { "id": 2, "username": "bodega", "rol": "ADMIN_TIENDA", "idTienda": 10, "idCliente": null }
}
```

Errores: `400` si falta el usuario o la clave; `401` con `"Usuario o clave incorrectos"` si el usuario no existe, la clave es incorrecta o la cuenta está dada de baja (mismo mensaje en los tres casos, a propósito).

El token dura 8 horas. El frontend lo guarda y lo envía en cada petición:

```
Authorization: Bearer <token>
```

### `GET /api/auth/me`

Devuelve `{ "usuario": { ... } }` con los datos de la sesión actual. `401` si no hay token o está vencido. Sirve para que el frontend sepa qué menú mostrar según el `rol`.

## Roles

| Rol | Puede |
|---|---|
| `ADMIN_SISTEMA` | Gestionar tiendas |
| `ADMIN_TIENDA` | Gestionar productos, clientes, compras y pagos de **su** tienda (`idTienda`) |
| `CLIENTE` | Consultar **su** cuenta (`idCliente`) |

## Cómo proteger una ruta (para quien programa un módulo)

```ts
import { autenticar, autorizar } from '../auth/index.js';

const router = Router();
router.use(autenticar, autorizar('ADMIN_TIENDA'));

router.get('/', async (req, res) => {
  const idTienda = req.usuario!.idTienda; // filtrar siempre por la tienda del usuario (RN-17)
  // ...
});
```

Los errores se lanzan con `throw new ErrorHttp(404, 'Cliente no encontrado')` (desde `comun/errores.ts`); el manejador central los convierte en la respuesta JSON.

## Pendiente de integrar

- **Usuarios en la base de datos (Jeffrey):** hoy el servidor arranca con un único administrador definido en `.env` (`ADMIN_USERNAME`, `ADMIN_PASSWORD`). Cuando exista el modelo `Usuario` en Prisma, hay que crear una clase que implemente `UsuarioRepositorio` (un solo método, `buscarPorUsername`) y pasarla a `crearApp` en `src/index.ts`. Las claves se guardan con `hashearClave`.
- **Bitácora:** registrar los inicios de sesión cuando exista el módulo de bitácora.
