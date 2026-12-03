import { Router } from 'express';
import { and, asc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { registrarEnBitacora } from '../../comun/bitacora.js';
import { ErrorHttp } from '../../comun/errores.js';
import { esquemaAcceso, esquemaEstado, idDeRuta, texto, textoOpcional, validar } from '../../comun/validacion.js';
import type { BaseDeDatos } from '../../db/conexion.js';
import { tiendas, usuarios } from '../../db/esquema.js';
import { autenticar, autorizar } from '../auth/auth.middleware.js';
import { hashearClave } from '../auth/auth.servicio.js';

const datosTienda = z.object({
  razonSocial: texto(150, 'Ingrese la razón social'),
  giro: texto(50, 'Ingrese el giro del negocio'),
  direccion: textoOpcional(200),
  telefono: textoOpcional(20),
});

const esquemaCrear = datosTienda.extend({
  ruc: z.string().trim().regex(/^(10|15|17|20)\d{9}$/, 'El RUC debe tener 11 dígitos y empezar con 10, 15, 17 o 20'),
  moneda: z.enum(['PEN', 'USD']).default('PEN'),
  administrador: esquemaAcceso,
});

async function usuarioExiste(db: BaseDeDatos, username: string) {
  const [u] = await db.select({ id: usuarios.id }).from(usuarios).where(eq(usuarios.username, username));
  return !!u;
}

/** Alta, baja y mantenimiento de tiendas. Solo el administrador del sistema. */
export function crearRutasTiendas(db: BaseDeDatos): Router {
  const router = Router();
  router.use(autenticar, autorizar('ADMIN_SISTEMA'));

  router.get('/', async (_req, res) => {
    const filas = await db
      .select({
        id: tiendas.id,
        ruc: tiendas.ruc,
        razonSocial: tiendas.razonSocial,
        giro: tiendas.giro,
        direccion: tiendas.direccion,
        telefono: tiendas.telefono,
        moneda: tiendas.moneda,
        estado: tiendas.estado,
        administrador: usuarios.username,
      })
      .from(tiendas)
      .leftJoin(usuarios, and(eq(usuarios.tiendaId, tiendas.id), eq(usuarios.rol, 'ADMIN_TIENDA')))
      .orderBy(asc(tiendas.razonSocial));
    res.json(filas);
  });

  router.post('/', async (req, res) => {
    const d = validar(esquemaCrear, req.body);
    const [mismoRuc] = await db.select({ id: tiendas.id }).from(tiendas).where(eq(tiendas.ruc, d.ruc));
    if (mismoRuc) throw new ErrorHttp(409, 'Ya existe una tienda con ese RUC');
    if (await usuarioExiste(db, d.administrador.username)) throw new ErrorHttp(409, 'Ese nombre de usuario ya está en uso');

    const passwordHash = await hashearClave(d.administrador.password);
    const tienda = await db.transaction(async (tx) => {
      const [t] = await tx
        .insert(tiendas)
        .values({ ruc: d.ruc, razonSocial: d.razonSocial, giro: d.giro, direccion: d.direccion, telefono: d.telefono, moneda: d.moneda })
        .returning();
      await tx
        .insert(usuarios)
        .values({ username: d.administrador.username, passwordHash, rol: 'ADMIN_TIENDA', tiendaId: t.id, correo: d.administrador.correo ?? null });
      await registrarEnBitacora(tx, { usuario: req.usuario, tiendaId: t.id, operacion: 'CREAR', entidad: 'tienda', entidadId: t.id, detalle: { ruc: t.ruc } });
      return t;
    });
    res.status(201).json({ ...tienda, administrador: d.administrador.username });
  });

  router.put('/:id', async (req, res) => {
    const id = idDeRuta(req);
    const d = validar(datosTienda, req.body);
    const [t] = await db.update(tiendas).set(d).where(eq(tiendas.id, id)).returning();
    if (!t) throw new ErrorHttp(404, 'Tienda no encontrada');
    await registrarEnBitacora(db, { usuario: req.usuario, tiendaId: id, operacion: 'ACTUALIZAR', entidad: 'tienda', entidadId: id });
    res.json(t);
  });

  router.patch('/:id/estado', async (req, res) => {
    const id = idDeRuta(req);
    const { estado } = validar(esquemaEstado, req.body);
    const [t] = await db.update(tiendas).set({ estado }).where(eq(tiendas.id, id)).returning();
    if (!t) throw new ErrorHttp(404, 'Tienda no encontrada');
    await registrarEnBitacora(db, {
      usuario: req.usuario,
      tiendaId: id,
      operacion: estado === 'ACTIVO' ? 'DAR_DE_ALTA' : 'DAR_DE_BAJA',
      entidad: 'tienda',
      entidadId: id,
    });
    res.json(t);
  });

  return router;
}
