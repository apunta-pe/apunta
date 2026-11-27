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

## Tiendas (`ADMIN_SISTEMA`)

| Método y ruta | Descripción |
|---|---|
| `GET /api/tiendas` | Lista las tiendas con el usuario de su administrador |
| `POST /api/tiendas` | Alta de tienda y de su administrador: `{ ruc, razonSocial, giro, direccion?, telefono?, moneda: "PEN" \| "USD", administrador: { username, password } }` |
| `PUT /api/tiendas/:id` | Actualiza `{ razonSocial, giro, direccion, telefono }` (el RUC y la moneda no cambian) |
| `PATCH /api/tiendas/:id/estado` | `{ estado: "ACTIVO" \| "INACTIVO" }`. Dar de baja una tienda bloquea el acceso de sus usuarios |

## Productos (`ADMIN_TIENDA`, solo los de su tienda)

| Método y ruta | Descripción |
|---|---|
| `GET /api/productos[?estado=ACTIVO]` | Lista los productos y servicios |
| `GET /api/productos/:id` | Detalle |
| `POST /api/productos` | `{ nombre, marca?, proveedor?, descripcion?, unidadMedida, imagenUrl?, precioContado, precioLista, modalidadVenta: "FIN_MES" \| "CUOTAS" \| "AMBAS" }` |
| `PUT /api/productos/:id` | Mismos campos |
| `PATCH /api/productos/:id/estado` | Alta o baja |

El precio de lista (crédito) debe ser mayor o igual al precio al contado.

## Clientes (`ADMIN_TIENDA`, solo los de su tienda)

| Método y ruta | Descripción |
|---|---|
| `GET /api/clientes[?estado=ACTIVO]` | Lista los clientes con sus condiciones de crédito |
| `GET /api/clientes/:id` | Detalle |
| `POST /api/clientes` | Alta, con acceso opcional al sistema: `{ ..., acceso?: { username, password } }` |
| `PUT /api/clientes/:id` | Actualiza datos y condiciones (aplican a las compras futuras) |
| `PATCH /api/clientes/:id/estado` | Alta o baja; dar de baja bloquea el acceso del cliente |

Campos del cliente: `nroDocumento` (DNI, 8 dígitos), `nombres`, `apellidos`, `telefono?`, `direccion?`, `tipoTasa` (`NOMINAL` \| `EFECTIVA`), `tasa` (porcentaje anual, hasta 7 decimales), `capitalizacionDias` (obligatorio si es nominal), `tipoTasaMora`, `tasaMora`, `capitalizacionMoraDias`, `limiteCredito`, `maxMeses` (1 a 36), `diaCorte` y `diaPago` (1 a 31, distintos), `horaCorte` (`HH:mm`, por defecto `23:59`) y `pactoCapitalizacion` (obligatorio para comprar en cuotas, D-04). La moneda es la de la tienda (D-02).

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

## Usuarios

Los usuarios están en la tabla `usuarios`. En el primer arranque se crea el administrador del sistema con `ADMIN_USERNAME` y `ADMIN_PASSWORD` del `.env`. Un usuario no puede entrar si está dado de baja, ni si su tienda o su cliente fueron dados de baja. Cada inicio de sesión queda en la bitácora.
