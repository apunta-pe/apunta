import { Router } from 'express';
import { and, asc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { registrarEnBitacora } from '../../comun/bitacora.js';
import { ErrorHttp } from '../../comun/errores.js';
import { decimal, esquemaEstado, idDeRuta, tiendaDe, texto, textoOpcional, validar } from '../../comun/validacion.js';
import type { BaseDeDatos } from '../../db/conexion.js';
import { productos } from '../../db/esquema.js';
import { autenticar, autorizar } from '../auth/auth.middleware.js';

const esquemaProducto = z
  .object({
    nombre: texto(100, 'Ingrese el nombre del producto o servicio'),
    marca: textoOpcional(100),
    proveedor: textoOpcional(100),
    descripcion: textoOpcional(200),
    unidadMedida: texto(20, 'Ingrese la unidad de medida'),
    imagenUrl: z
      .string()
      .trim()
      .max(2000)
      .refine((v) => v === '' || /^https?:\/\//.test(v), 'La imagen debe ser una dirección web (http o https)')
      .default(''),
    precioContado: decimal(2, 'El precio al contado debe ser mayor que cero'),
    precioLista: decimal(2, 'El precio de lista debe ser mayor que cero'),
    modalidadVenta: z.enum(['FIN_MES', 'CUOTAS', 'AMBAS']).default('AMBAS'),
  })
  .refine((p) => Number(p.precioLista) >= Number(p.precioContado), {
    message: 'El precio de lista (crédito) no puede ser menor que el precio al contado',
    path: ['precioLista'],
  });

/** Productos y servicios de la tienda. Solo el administrador de la tienda. */
export function crearRutasProductos(db: BaseDeDatos): Router {
  const router = Router();
  router.use(autenticar, autorizar('ADMIN_TIENDA'));

  const buscar = async (tiendaId: number, id: number) => {
    const [p] = await db.select().from(productos).where(and(eq(productos.id, id), eq(productos.tiendaId, tiendaId)));
    if (!p) throw new ErrorHttp(404, 'Producto no encontrado');
    return p;
  };

  router.get('/', async (req, res) => {
    const tiendaId = tiendaDe(req);
    const soloActivos = req.query.estado === 'ACTIVO';
    const filas = await db
      .select()
      .from(productos)
      .where(soloActivos ? and(eq(productos.tiendaId, tiendaId), eq(productos.estado, 'ACTIVO')) : eq(productos.tiendaId, tiendaId))
      .orderBy(asc(productos.nombre));
    res.json(filas);
  });

  router.get('/:id', async (req, res) => {
    res.json(await buscar(tiendaDe(req), idDeRuta(req)));
  });

  router.post('/', async (req, res) => {
    const tiendaId = tiendaDe(req);
    const d = validar(esquemaProducto, req.body);
    const [p] = await db.insert(productos).values({ ...d, tiendaId }).returning();
    await registrarEnBitacora(db, { usuario: req.usuario, operacion: 'CREAR', entidad: 'producto', entidadId: p.id });
    res.status(201).json(p);
  });

  router.put('/:id', async (req, res) => {
    const tiendaId = tiendaDe(req);
    const id = idDeRuta(req);
    await buscar(tiendaId, id);
    const d = validar(esquemaProducto, req.body);
    const [p] = await db.update(productos).set(d).where(eq(productos.id, id)).returning();
    await registrarEnBitacora(db, { usuario: req.usuario, operacion: 'ACTUALIZAR', entidad: 'producto', entidadId: id });
    res.json(p);
  });

  router.patch('/:id/estado', async (req, res) => {
    const tiendaId = tiendaDe(req);
    const id = idDeRuta(req);
    await buscar(tiendaId, id);
    const { estado } = validar(esquemaEstado, req.body);
    const [p] = await db.update(productos).set({ estado }).where(eq(productos.id, id)).returning();
    await registrarEnBitacora(db, {
      usuario: req.usuario,
      operacion: estado === 'ACTIVO' ? 'DAR_DE_ALTA' : 'DAR_DE_BAJA',
      entidad: 'producto',
      entidadId: id,
    });
    res.json(p);
  });

  return router;
}
