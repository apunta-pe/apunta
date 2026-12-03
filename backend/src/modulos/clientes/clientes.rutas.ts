import { Router } from 'express';
import { and, asc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { registrarEnBitacora } from '../../comun/bitacora.js';
import { ErrorHttp } from '../../comun/errores.js';
import { decimal, esquemaAcceso, esquemaEstado, idDeRuta, tiendaDe, texto, textoOpcional, validar } from '../../comun/validacion.js';
import type { BaseDeDatos } from '../../db/conexion.js';
import { clientes, tiendas, usuarios } from '../../db/esquema.js';
import { esHoraValida } from '../../finanzas/fechas.js';
import { autenticar, autorizar } from '../auth/auth.middleware.js';
import { hashearClave } from '../auth/auth.servicio.js';

const dia = (mensaje: string) => z.coerce.number().int(mensaje).min(1, mensaje).max(31, mensaje);
const capitalizacion = z.coerce.number().int().min(1).max(360).nullable().optional();

const esquemaCliente = z
  .object({
    nroDocumento: z.string().trim().regex(/^\d{8}$/, 'El DNI debe tener exactamente 8 dígitos'),
    nombres: texto(80, 'Ingrese los nombres'),
    apellidos: texto(80, 'Ingrese los apellidos'),
    telefono: textoOpcional(20),
    direccion: textoOpcional(200),
    tipoTasa: z.enum(['NOMINAL', 'EFECTIVA'], { message: 'El tipo de tasa debe ser NOMINAL o EFECTIVA' }),
    tasa: decimal(7, 'La tasa de interés debe ser mayor que cero'),
    capitalizacionDias: capitalizacion,
    tipoTasaMora: z.enum(['NOMINAL', 'EFECTIVA'], { message: 'El tipo de tasa moratoria debe ser NOMINAL o EFECTIVA' }),
    tasaMora: decimal(7, 'La tasa moratoria debe ser mayor que cero'),
    capitalizacionMoraDias: capitalizacion,
    limiteCredito: decimal(2, 'El límite de crédito debe ser mayor que cero'),
    maxMeses: z.coerce.number().int().min(1, 'Los meses máximos deben estar entre 1 y 36').max(36, 'Los meses máximos deben estar entre 1 y 36'),
    diaCorte: dia('El día de corte debe estar entre 1 y 31'),
    horaCorte: z.string().trim().refine(esHoraValida, 'La hora de corte debe tener el formato HH:mm').default('23:59'),
    diaPago: dia('El día de pago debe estar entre 1 y 31'),
    pactoCapitalizacion: z.boolean().default(false),
  })
  .refine((c) => c.tipoTasa === 'EFECTIVA' || !!c.capitalizacionDias, {
    message: 'Con tasa nominal indique cada cuántos días se capitaliza',
    path: ['capitalizacionDias'],
  })
  .refine((c) => c.tipoTasaMora === 'EFECTIVA' || !!c.capitalizacionMoraDias, {
    message: 'Con tasa moratoria nominal indique cada cuántos días se capitaliza',
    path: ['capitalizacionMoraDias'],
  })
  .refine((c) => c.diaPago !== c.diaCorte, {
    message: 'El día de pago debe ser distinto del día de corte',
    path: ['diaPago'],
  })
  .transform((c) => ({
    ...c,
    capitalizacionDias: c.tipoTasa === 'NOMINAL' ? c.capitalizacionDias! : null,
    capitalizacionMoraDias: c.tipoTasaMora === 'NOMINAL' ? c.capitalizacionMoraDias! : null,
  }));

const esquemaCrear = z.object({ acceso: esquemaAcceso.optional() });

/** Clientes de la tienda y sus condiciones de crédito. Solo el administrador de la tienda. */
export function crearRutasClientes(db: BaseDeDatos): Router {
  const router = Router();
  router.use(autenticar, autorizar('ADMIN_TIENDA'));

  const consulta = () =>
    db
      .select({
        id: clientes.id,
        nroDocumento: clientes.nroDocumento,
        nombres: clientes.nombres,
        apellidos: clientes.apellidos,
        telefono: clientes.telefono,
        direccion: clientes.direccion,
        tipoTasa: clientes.tipoTasa,
        tasa: clientes.tasa,
        capitalizacionDias: clientes.capitalizacionDias,
        tipoTasaMora: clientes.tipoTasaMora,
        tasaMora: clientes.tasaMora,
        capitalizacionMoraDias: clientes.capitalizacionMoraDias,
        moneda: clientes.moneda,
        limiteCredito: clientes.limiteCredito,
        maxMeses: clientes.maxMeses,
        diaCorte: clientes.diaCorte,
        horaCorte: clientes.horaCorte,
        diaPago: clientes.diaPago,
        pactoCapitalizacion: clientes.pactoCapitalizacion,
        estado: clientes.estado,
        usuario: usuarios.username,
      })
      .from(clientes)
      .leftJoin(usuarios, eq(usuarios.clienteId, clientes.id));

  const buscar = async (tiendaId: number, id: number) => {
    const [c] = await consulta().where(and(eq(clientes.id, id), eq(clientes.tiendaId, tiendaId)));
    if (!c) throw new ErrorHttp(404, 'Cliente no encontrado');
    return c;
  };

  const documentoRepetido = async (tiendaId: number, nroDocumento: string, excepto?: number) => {
    const [c] = await db
      .select({ id: clientes.id })
      .from(clientes)
      .where(and(eq(clientes.tiendaId, tiendaId), eq(clientes.nroDocumento, nroDocumento)));
    return !!c && c.id !== excepto;
  };

  router.get('/', async (req, res) => {
    const tiendaId = tiendaDe(req);
    const filtro = req.query.estado === 'ACTIVO' ? and(eq(clientes.tiendaId, tiendaId), eq(clientes.estado, 'ACTIVO')) : eq(clientes.tiendaId, tiendaId);
    res.json(await consulta().where(filtro).orderBy(asc(clientes.apellidos), asc(clientes.nombres)));
  });

  router.get('/:id', async (req, res) => {
    res.json(await buscar(tiendaDe(req), idDeRuta(req)));
  });

  router.post('/', async (req, res) => {
    const tiendaId = tiendaDe(req);
    const d = validar(esquemaCliente, req.body);
    const { acceso } = validar(esquemaCrear, req.body);
    if (await documentoRepetido(tiendaId, d.nroDocumento)) throw new ErrorHttp(409, 'Ya existe un cliente con ese DNI en la tienda');
    if (acceso) {
      const [u] = await db.select({ id: usuarios.id }).from(usuarios).where(eq(usuarios.username, acceso.username));
      if (u) throw new ErrorHttp(409, 'Ese nombre de usuario ya está en uso');
    }
    const [tienda] = await db.select({ moneda: tiendas.moneda }).from(tiendas).where(eq(tiendas.id, tiendaId));
    const passwordHash = acceso ? await hashearClave(acceso.password) : null;

    const cliente = await db.transaction(async (tx) => {
      const [c] = await tx.insert(clientes).values({ ...d, tiendaId, moneda: tienda.moneda }).returning({ id: clientes.id });
      if (acceso && passwordHash) {
        await tx
          .insert(usuarios)
          .values({ username: acceso.username, passwordHash, rol: 'CLIENTE', tiendaId, clienteId: c.id, correo: acceso.correo ?? null });
      }
      await registrarEnBitacora(tx, { usuario: req.usuario, operacion: 'CREAR', entidad: 'cliente', entidadId: c.id });
      return c;
    });
    res.status(201).json(await buscar(tiendaId, cliente.id));
  });

  router.put('/:id', async (req, res) => {
    const tiendaId = tiendaDe(req);
    const id = idDeRuta(req);
    await buscar(tiendaId, id);
    const d = validar(esquemaCliente, req.body);
    if (await documentoRepetido(tiendaId, d.nroDocumento, id)) throw new ErrorHttp(409, 'Ya existe un cliente con ese DNI en la tienda');
    // Las nuevas condiciones se aplican a las compras futuras: cada compra guarda su propio cálculo.
    await db.update(clientes).set(d).where(eq(clientes.id, id));
    await registrarEnBitacora(db, { usuario: req.usuario, operacion: 'ACTUALIZAR', entidad: 'cliente', entidadId: id });
    res.json(await buscar(tiendaId, id));
  });

  router.patch('/:id/estado', async (req, res) => {
    const tiendaId = tiendaDe(req);
    const id = idDeRuta(req);
    await buscar(tiendaId, id);
    const { estado } = validar(esquemaEstado, req.body);
    await db.update(clientes).set({ estado }).where(eq(clientes.id, id));
    await registrarEnBitacora(db, {
      usuario: req.usuario,
      operacion: estado === 'ACTIVO' ? 'DAR_DE_ALTA' : 'DAR_DE_BAJA',
      entidad: 'cliente',
      entidadId: id,
    });
    res.json(await buscar(tiendaId, id));
  });

  return router;
}
