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

Por seguridad, tras 10 intentos fallidos desde la misma IP en 15 minutos, el login responde `429` hasta que pase ese tiempo (los intentos exitosos no cuentan).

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

## Compras (`ADMIN_TIENDA`)

| Método y ruta | Descripción |
|---|---|
| `POST /api/compras/simular` | Calcula la compra sin guardarla (para mostrar el plan antes de confirmar) |
| `POST /api/compras` | Registra la compra: `{ clienteId, items: [{ productoId, cantidad }], modalidad: "FIN_MES" \| "CUOTAS", nCuotas?, fechaHora? }` |
| `GET /api/compras?clienteId=` | Compras del cliente, de la más reciente a la más antigua |
| `GET /api/compras/:id` | Detalle con productos y cronograma de cuotas |
| `GET /api/estado-cuenta/:clienteId` | Límite, deuda vigente, disponible, TEA, TEA moratoria y próximas cuotas |

- `fechaHora` (`AAAA-MM-DDTHH:mm`, hora de Lima) es opcional: por defecto es el momento actual. Sirve para registrar una compra anotada antes; no puede ser futura ni caer en un ciclo cuyo listado ya se emitió.
- Se usa el precio de lista (RN-08). Se rechaza si supera el crédito disponible (RN-06), si las cuotas superan los meses máximos (RN-07), si el cliente no pactó la capitalización (D-04) o si un producto no admite la modalidad.
- Respuesta: ciclo (`fechaCorteCiclo`, `fechaPagoCiclo`), `diasGracia`, `tea` y, según la modalidad, `interes` (fin de mes) o `montoCapitalizado` y `cuotas` (método francés).

## Listados de pago (`ADMIN_TIENDA`)

| Método y ruta | Descripción |
|---|---|
| `GET /api/listados[?clienteId=]` | Genera los listados cuyo corte ya pasó (D-03) y los devuelve; sin `clienteId`, los de toda la tienda |
| `GET /api/listados/:id[?fecha=AAAA-MM-DD]` | Detalle con las compras y cuotas ordenadas por fecha. Si no está pagado, `aPagar` indica los días de mora, la mora y el total a pagar en `fecha` (por defecto, hoy) |

## Pagos (`ADMIN_TIENDA`)

| Método y ruta | Descripción |
|---|---|
| `POST /api/pagos` | `{ listadoId, fechaPago, monto }`. El monto debe ser exactamente el total más la mora (RN-14). Devuelve la imputación: `interesMora`, `interesCompensatorio`, `capital` (RN-15) |
| `GET /api/pagos[?clienteId=]` | Pagos registrados |

## Mi cuenta (`CLIENTE`)

`GET /api/mi-cuenta` (estado de cuenta), `GET /api/mi-cuenta/compras`, `GET /api/mi-cuenta/compras/:id`, `GET /api/mi-cuenta/listados`, `GET /api/mi-cuenta/listados/:id[?fecha=]`, `GET /api/mi-cuenta/pagos`. Cada cliente solo ve su propia cuenta.

## Bitácora (`ADMIN_SISTEMA`, `ADMIN_TIENDA`)

`GET /api/bitacora`: las últimas 200 operaciones (la tienda solo ve las suyas).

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
