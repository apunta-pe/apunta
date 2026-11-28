import { useState, type FormEvent } from 'react';
import { Package, Plus } from 'lucide-react';
import { api } from '../api';
import { Campo, Cargando, Insignia, Mensaje } from '../componentes/Campo';
import { dinero, nombreModalidad } from '../formato';
import { useSesion } from '../sesion';
import type { Producto } from '../tipos';
import { useCarga } from '../useCarga';

const vacio = {
  nombre: '',
  marca: '',
  proveedor: '',
  descripcion: '',
  unidadMedida: 'unidad',
  imagenUrl: '',
  precioContado: '',
  precioLista: '',
  modalidadVenta: 'AMBAS' as Producto['modalidadVenta'],
};

export function Productos() {
  const { moneda } = useSesion();
  const { datos, error, cargando, recargar } = useCarga(() => api<Producto[]>('/productos'));
  const [form, setForm] = useState(vacio);
  const [editando, setEditando] = useState<number | null>(null);
  const [abierto, setAbierto] = useState(false);
  const [msg, setMsg] = useState({ error: '', ok: '' });

  const cambiar = (k: keyof typeof vacio, v: string) => setForm((f) => ({ ...f, [k]: v }));

  function abrir(p?: Producto) {
    setForm(
      p
        ? { nombre: p.nombre, marca: p.marca, proveedor: p.proveedor, descripcion: p.descripcion, unidadMedida: p.unidadMedida, imagenUrl: p.imagenUrl, precioContado: p.precioContado, precioLista: p.precioLista, modalidadVenta: p.modalidadVenta }
        : vacio,
    );
    setEditando(p?.id ?? null);
    setAbierto(true);
    setMsg({ error: '', ok: '' });
  }

  async function guardar(e: FormEvent) {
    e.preventDefault();
    try {
      if (editando) await api(`/productos/${editando}`, 'PUT', form);
      else await api('/productos', 'POST', form);
      setAbierto(false);
      setMsg({ error: '', ok: editando ? 'Producto actualizado.' : 'Producto registrado.' });
      recargar();
    } catch (err) {
      setMsg({ error: (err as Error).message, ok: '' });
    }
  }

  async function cambiarEstado(p: Producto) {
    try {
      await api(`/productos/${p.id}/estado`, 'PATCH', { estado: p.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO' });
      recargar();
    } catch (err) {
      setMsg({ error: (err as Error).message, ok: '' });
    }
  }

  return (
    <>
      <div className="titulo-pagina">
        <h1>Productos y servicios</h1>
        <button className="btn-primario" onClick={() => abrir()}>
          <Plus size={18} aria-hidden="true" /> Nuevo producto
        </button>
      </div>
      <Mensaje tipo="ok">{msg.ok}</Mensaje>
      {!abierto && <Mensaje tipo="error">{msg.error}</Mensaje>}

      {abierto && (
        <form className="panel-formulario" onSubmit={guardar}>
          <h2>{editando ? 'Editar producto' : 'Nuevo producto o servicio'}</h2>
          <div className="form-grid">
            <Campo etiqueta="Nombre" ayuda="Nombre del producto o servicio, como lo reconoce el cliente." ancho="doble">
              <input value={form.nombre} onChange={(e) => cambiar('nombre', e.target.value)} required />
            </Campo>
            <Campo etiqueta="Marca" ayuda="Marca del producto (opcional).">
              <input value={form.marca} onChange={(e) => cambiar('marca', e.target.value)} />
            </Campo>
            <Campo etiqueta="Proveedor" ayuda="Quién le vende el producto a la tienda (opcional).">
              <input value={form.proveedor} onChange={(e) => cambiar('proveedor', e.target.value)} />
            </Campo>
            <Campo etiqueta="Descripción" ayuda="Detalle adicional: presentación, tamaño, sabor, etc. (opcional)." ancho="doble">
              <input value={form.descripcion} onChange={(e) => cambiar('descripcion', e.target.value)} />
            </Campo>
            <Campo etiqueta="Unidad de medida" ayuda="Cómo se vende: kg, litro, unidad, paquete, servicio…">
              <input value={form.unidadMedida} onChange={(e) => cambiar('unidadMedida', e.target.value)} required />
            </Campo>
            <Campo etiqueta="Imagen (URL)" ayuda="Dirección web de una foto del producto, que empiece con http o https (opcional).">
              <input value={form.imagenUrl} onChange={(e) => cambiar('imagenUrl', e.target.value)} placeholder="https://…" />
            </Campo>
            <Campo etiqueta="Precio al contado" ayuda="Precio si el cliente paga en el momento.">
              <input type="number" min="0.01" step="0.01" value={form.precioContado} onChange={(e) => cambiar('precioContado', e.target.value)} required />
            </Campo>
            <Campo etiqueta="Precio de lista (crédito)" ayuda="Precio que se cobra en las compras a crédito. Debe ser mayor o igual al precio al contado.">
              <input type="number" min="0.01" step="0.01" value={form.precioLista} onChange={(e) => cambiar('precioLista', e.target.value)} required />
            </Campo>
            <Campo etiqueta="Venta a crédito" ayuda="Si el producto puede venderse a fin de mes (un solo pago en la fecha de pago), en cuotas mensuales, o de ambas formas.">
              <select value={form.modalidadVenta} onChange={(e) => cambiar('modalidadVenta', e.target.value)}>
                <option value="AMBAS">Fin de mes o en cuotas</option>
                <option value="FIN_MES">Solo fin de mes</option>
                <option value="CUOTAS">Solo en cuotas</option>
              </select>
            </Campo>
          </div>
          <Mensaje tipo="error">{msg.error}</Mensaje>
          <div className="acciones-form">
            <button type="button" className="btn-secundario" onClick={() => setAbierto(false)}>
              Cancelar
            </button>
            <button type="submit" className="btn-primario">
              {editando ? 'Guardar cambios' : 'Registrar producto'}
            </button>
          </div>
        </form>
      )}

      {cargando && !datos ? (
        <Cargando />
      ) : (
        <>
          <Mensaje tipo="error">{error}</Mensaje>
          <div className="tabla-contenedor">
            <table>
              <thead>
                <tr>
                  <th></th>
                  <th>Producto</th>
                  <th>Unidad</th>
                  <th>Contado</th>
                  <th>Lista (crédito)</th>
                  <th>Venta a crédito</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {datos?.length === 0 && (
                  <tr>
                    <td colSpan={8} className="sin-datos">
                      Todavía no hay productos. Registre los que vende a crédito.
                    </td>
                  </tr>
                )}
                {datos?.map((p) => (
                  <tr key={p.id}>
                    <td className="celda-imagen">{p.imagenUrl ? <img src={p.imagenUrl} alt="" /> : <span className="sin-imagen"><Package size={20} aria-hidden="true" /></span>}</td>
                    <td>
                      <strong>{p.nombre}</strong>
                      <small className="secundario">{[p.marca, p.proveedor].filter(Boolean).join(' · ')}</small>
                    </td>
                    <td>{p.unidadMedida}</td>
                    <td className="num">{dinero(p.precioContado, moneda)}</td>
                    <td className="num">{dinero(p.precioLista, moneda)}</td>
                    <td>{nombreModalidad(p.modalidadVenta)}</td>
                    <td>
                      <Insignia estado={p.estado} />
                    </td>
                    <td className="acciones">
                      <button className="accion-link" onClick={() => abrir(p)}>
                        Editar
                      </button>
                      <button className="accion-link" onClick={() => cambiarEstado(p)}>
                        {p.estado === 'ACTIVO' ? 'Dar de baja' : 'Dar de alta'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
