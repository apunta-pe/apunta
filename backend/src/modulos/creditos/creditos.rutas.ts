import { Router, type Request } from 'express';
import { and, desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { ErrorHttp } from '../../comun/errores.js';
import { decimal, idDeRuta, tiendaDe, validar } from '../../comun/validacion.js';
import type { BaseDeDatos } from '../../db/conexion.js';
import { bitacora, clientes, usuarios } from '../../db/esquema.js';
import { fechaDe, type FechaHora } from '../../finanzas/fechas.js';
import { autenticar, autorizar } from '../auth/auth.middleware.js';
import {
  estadoDeCuenta,
  generarListados,
  listarCompras,
  listarListados,
  listarPagos,
  obtenerCliente,
  obtenerCompra,
  obtenerListado,
  registrarCompra,
  registrarPago,
  simularCompra,
} from './creditos.servicio.js';

export type Reloj = () => FechaHora;

const esquemaCompra = z
  .object({
    clienteId: z.coerce.number().int().positive('Seleccione un cliente'),
    items: z
      .array(
        z.object({
          productoId: z.coerce.number().int().positive(),
          cantidad: decimal(2, 'La cantidad debe ser mayor que cero'),
        }),
      )
      .min(1, 'Agregue al menos un producto'),
    modalidad: z.enum(['FIN_MES', 'CUOTAS'], { message: 'La modalidad debe ser FIN_MES o CUOTAS' }),
    nCuotas: z.coerce.number().int().min(1, 'El número de cuotas debe ser al menos 1').default(1),
    fechaHora: z.string().optional(),
  })
  .transform((c) => ({ ...c, nCuotas: c.modalidad === 'FIN_MES' ? 1 : c.nCuotas }));

const esquemaPago = z.object({
  listadoId: z.coerce.number().int().positive(),
  fechaPago: z.string(),
  monto: decimal(2, 'El monto debe ser mayor que cero'),
});

const clienteDeConsulta = (req: Request) => {
  const v = req.query.clienteId;
  if (v === undefined || v === '') return undefined;
  const id = Number(v);
  if (!Number.isInteger(id) || id <= 0) throw new ErrorHttp(400, 'clienteId inválido');
  return id;
};

/** Ids de los clientes a consultar: uno (validando que sea de la tienda) o todos los de la tienda. */
async function clientesDeLaTienda(db: BaseDeDatos, tiendaId: number, clienteId?: number) {
  if (clienteId) return [await obtenerCliente(db, tiendaId, clienteId)];
  return db.select().from(clientes).where(eq(clientes.tiendaId, tiendaId));
}

/** Compras, listados, pagos y estado de cuenta, para el administrador de la tienda. */
export function crearRutasCreditos(db: BaseDeDatos, reloj: Reloj): Router {
  const router = Router();
  // Se monta en /api, así que la protección va en cada ruta y no con router.use.
  const tienda = [autenticar, autorizar('ADMIN_TIENDA')];

  // ----- compras
  router.post('/compras/simular', ...tienda, async (req, res) => {
    res.json(await simularCompra(db, tiendaDe(req), validar(esquemaCompra, req.body), reloj()));
  });

  router.post('/compras', ...tienda, async (req, res) => {
    res.status(201).json(await registrarCompra(db, req.usuario!, tiendaDe(req), validar(esquemaCompra, req.body), reloj()));
  });

  router.get('/compras', ...tienda, async (req, res) => {
    const clienteId = clienteDeConsulta(req);
    if (!clienteId) throw new ErrorHttp(400, 'Indique el clienteId');
    await obtenerCliente(db, tiendaDe(req), clienteId);
    res.json(await listarCompras(db, clienteId));
  });

  router.get('/compras/:id', ...tienda, async (req, res) => {
    res.json(await obtenerCompra(db, tiendaDe(req), idDeRuta(req)));
  });

  // ----- estado de cuenta
  router.get('/estado-cuenta/:id', ...tienda, async (req, res) => {
    res.json(await estadoDeCuenta(db, await obtenerCliente(db, tiendaDe(req), idDeRuta(req))));
  });

  // ----- listados de pago (se generan al consultarlos, D-03)
  router.get('/listados', ...tienda, async (req, res) => {
    const lista = await clientesDeLaTienda(db, tiendaDe(req), clienteDeConsulta(req));
    const ahora = reloj();
    for (const c of lista) await generarListados(db, c, ahora);
    res.json(await listarListados(db, lista.map((c) => c.id), fechaDe(ahora)));
  });

  router.get('/listados/:id', ...tienda, async (req, res) => {
    const fecha = typeof req.query.fecha === 'string' ? req.query.fecha : fechaDe(reloj());
    res.json(await obtenerListado(db, tiendaDe(req), idDeRuta(req), fecha));
  });

  // ----- pagos
  router.post('/pagos', ...tienda, async (req, res) => {
    res.status(201).json(await registrarPago(db, req.usuario!, tiendaDe(req), validar(esquemaPago, req.body), reloj()));
  });

  router.get('/pagos', ...tienda, async (req, res) => {
    const lista = await clientesDeLaTienda(db, tiendaDe(req), clienteDeConsulta(req));
    res.json(await listarPagos(db, lista.map((c) => c.id)));
  });

  return router;
}

/** Consulta del cliente sobre su propia cuenta (rol CLIENTE). */
export function crearRutasMiCuenta(db: BaseDeDatos, reloj: Reloj): Router {
  const router = Router();
  router.use(autenticar, autorizar('CLIENTE'));

  const miCliente = async (req: Request) => {
    const { idTienda, idCliente } = req.usuario!;
    if (!idTienda || !idCliente) throw new ErrorHttp(403, 'El usuario no está asociado a un cliente');
    return obtenerCliente(db, idTienda, idCliente);
  };

  router.get('/', async (req, res) => {
    res.json(await estadoDeCuenta(db, await miCliente(req)));
  });

  router.get('/compras', async (req, res) => {
    res.json(await listarCompras(db, (await miCliente(req)).id));
  });

  router.get('/compras/:id', async (req, res) => {
    const c = await miCliente(req);
    res.json(await obtenerCompra(db, c.tiendaId, idDeRuta(req), c.id));
  });

  router.get('/listados', async (req, res) => {
    const c = await miCliente(req);
    const ahora = reloj();
    await generarListados(db, c, ahora);
    res.json(await listarListados(db, [c.id], fechaDe(ahora)));
  });

  router.get('/listados/:id', async (req, res) => {
    const c = await miCliente(req);
    const fecha = typeof req.query.fecha === 'string' ? req.query.fecha : fechaDe(reloj());
    res.json(await obtenerListado(db, c.tiendaId, idDeRuta(req), fecha, c.id));
  });

  router.get('/pagos', async (req, res) => {
    res.json(await listarPagos(db, [(await miCliente(req)).id]));
  });

  return router;
}

/** Bitácora: el administrador del sistema ve todo; el de una tienda, solo lo de su tienda. */
export function crearRutasBitacora(db: BaseDeDatos): Router {
  const router = Router();
  router.use(autenticar, autorizar('ADMIN_SISTEMA', 'ADMIN_TIENDA'));
  router.get('/', async (req, res) => {
    const filtro = req.usuario!.rol === 'ADMIN_TIENDA' ? eq(bitacora.tiendaId, tiendaDe(req)) : undefined;
    const filas = await db
      .select({
        id: bitacora.id,
        fechaHora: bitacora.fechaHora,
        usuario: usuarios.username,
        operacion: bitacora.operacion,
        entidad: bitacora.entidad,
        entidadId: bitacora.entidadId,
        detalle: bitacora.detalle,
      })
      .from(bitacora)
      .leftJoin(usuarios, eq(bitacora.usuarioId, usuarios.id))
      .where(filtro ? and(filtro) : undefined)
      .orderBy(desc(bitacora.id))
      .limit(200);
    res.json(filas);
  });
  return router;
}
