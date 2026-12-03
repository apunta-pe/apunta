import { useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { api } from '../api';
import { Campo, Cargando, Insignia, Mensaje } from '../componentes/Campo';
import type { Tienda } from '../tipos';
import { useCarga } from '../useCarga';

const vacia = { ruc: '', razonSocial: '', giro: 'Bodega', direccion: '', telefono: '', moneda: 'PEN', username: '', password: '', correo: '' };
const giros = ['Bodega', 'Minimarket', 'Panadería', 'Carnicería', 'Pollería', 'Pescadería', 'Frutería', 'Bazar', 'Licorería', 'Peluquería', 'Spa', 'Otro'];

export function Tiendas() {
  const { datos, error, cargando, recargar } = useCarga(() => api<Tienda[]>('/tiendas'));
  const [form, setForm] = useState(vacia);
  const [editando, setEditando] = useState<number | null>(null);
  const [abierto, setAbierto] = useState(false);
  const [msg, setMsg] = useState({ error: '', ok: '' });

  const cambiar = (k: keyof typeof vacia, v: string) => setForm((f) => ({ ...f, [k]: v }));

  function nueva() {
    setForm(vacia);
    setEditando(null);
    setAbierto(true);
    setMsg({ error: '', ok: '' });
  }

  function editar(t: Tienda) {
    setForm({ ...vacia, ruc: t.ruc, razonSocial: t.razonSocial, giro: t.giro, direccion: t.direccion, telefono: t.telefono, moneda: t.moneda });
    setEditando(t.id);
    setAbierto(true);
    setMsg({ error: '', ok: '' });
  }

  async function guardar(e: FormEvent) {
    e.preventDefault();
    try {
      const datosTienda = { razonSocial: form.razonSocial, giro: form.giro, direccion: form.direccion, telefono: form.telefono };
      if (editando) await api(`/tiendas/${editando}`, 'PUT', datosTienda);
      else
        await api('/tiendas', 'POST', {
          ...datosTienda,
          ruc: form.ruc,
          moneda: form.moneda,
          administrador: { username: form.username, password: form.password, correo: form.correo },
        });
      setAbierto(false);
      setMsg({ error: '', ok: editando ? 'Tienda actualizada.' : `Tienda registrada. Su administrador ya puede ingresar como "${form.username}".` });
      recargar();
    } catch (err) {
      setMsg({ error: (err as Error).message, ok: '' });
    }
  }

  async function cambiarEstado(t: Tienda) {
    const estado = t.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';
    if (estado === 'INACTIVO' && !confirm(`¿Dar de baja "${t.razonSocial}"? Sus usuarios ya no podrán ingresar.`)) return;
    try {
      await api(`/tiendas/${t.id}/estado`, 'PATCH', { estado });
      recargar();
    } catch (err) {
      setMsg({ error: (err as Error).message, ok: '' });
    }
  }

  return (
    <>
      <div className="titulo-pagina">
        <h1>Tiendas</h1>
        <button className="btn-primario" onClick={nueva}>
          <Plus size={18} aria-hidden="true" /> Registrar tienda
        </button>
      </div>
      <Mensaje tipo="ok">{msg.ok}</Mensaje>
      {!abierto && <Mensaje tipo="error">{msg.error}</Mensaje>}

      {abierto && (
        <form className="panel-formulario" onSubmit={guardar}>
          <h2>{editando ? 'Editar tienda' : 'Nueva tienda'}</h2>
          <div className="form-grid">
            <Campo etiqueta="RUC" ayuda="Registro Único de Contribuyente: 11 dígitos, empieza con 10, 15, 17 o 20. No se puede cambiar luego.">
              <input value={form.ruc} onChange={(e) => cambiar('ruc', e.target.value)} disabled={!!editando} maxLength={11} inputMode="numeric" required />
            </Campo>
            <Campo etiqueta="Razón social" ayuda="Nombre legal o comercial del negocio." ancho="doble">
              <input value={form.razonSocial} onChange={(e) => cambiar('razonSocial', e.target.value)} required />
            </Campo>
            <Campo etiqueta="Giro" ayuda="Tipo de negocio. El sistema funciona igual para cualquier giro.">
              <select value={form.giro} onChange={(e) => cambiar('giro', e.target.value)}>
                {giros.map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
            </Campo>
            <Campo etiqueta="Dirección" ayuda="Dirección del local (opcional)." ancho="doble">
              <input value={form.direccion} onChange={(e) => cambiar('direccion', e.target.value)} />
            </Campo>
            <Campo etiqueta="Teléfono" ayuda="Teléfono de contacto (opcional).">
              <input value={form.telefono} onChange={(e) => cambiar('telefono', e.target.value)} />
            </Campo>
            <Campo etiqueta="Moneda" ayuda="Moneda en que la tienda otorga crédito. Todos sus clientes y productos la usan. No se puede cambiar luego.">
              <select value={form.moneda} onChange={(e) => cambiar('moneda', e.target.value)} disabled={!!editando}>
                <option value="PEN">Soles (S/)</option>
                <option value="USD">Dólares (US$)</option>
              </select>
            </Campo>
            {!editando && (
              <>
                <Campo etiqueta="Usuario del administrador" ayuda="Usuario con el que el dueño de la tienda ingresará: 4 a 30 caracteres, sin espacios.">
                  <input value={form.username} onChange={(e) => cambiar('username', e.target.value)} autoComplete="off" required />
                </Campo>
                <Campo etiqueta="Clave del administrador" ayuda="Clave inicial, de al menos 8 caracteres. Entréguela al dueño de la tienda.">
                  <input type="password" value={form.password} onChange={(e) => cambiar('password', e.target.value)} autoComplete="new-password" required />
                </Campo>
                <Campo etiqueta="Correo del administrador" ayuda="Correo del dueño de la tienda. Ahí le llega el código de 6 dígitos cada vez que ingresa y el código para cambiar su clave.">
                  <input type="email" value={form.correo} onChange={(e) => cambiar('correo', e.target.value)} autoComplete="off" required />
                </Campo>
              </>
            )}
          </div>
          <Mensaje tipo="error">{msg.error}</Mensaje>
          <div className="acciones-form">
            <button type="button" className="btn-secundario" onClick={() => setAbierto(false)}>
              Cancelar
            </button>
            <button type="submit" className="btn-primario">
              {editando ? 'Guardar cambios' : 'Registrar tienda'}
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
                  <th>RUC</th>
                  <th>Razón social</th>
                  <th>Giro</th>
                  <th>Moneda</th>
                  <th>Administrador</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {datos?.length === 0 && (
                  <tr>
                    <td colSpan={7} className="sin-datos">
                      Todavía no hay tiendas registradas.
                    </td>
                  </tr>
                )}
                {datos?.map((t) => (
                  <tr key={t.id}>
                    <td>{t.ruc}</td>
                    <td>{t.razonSocial}</td>
                    <td>{t.giro}</td>
                    <td>{t.moneda}</td>
                    <td>{t.administrador ?? '—'}</td>
                    <td>
                      <Insignia estado={t.estado} />
                    </td>
                    <td className="acciones">
                      <button className="accion-link" onClick={() => editar(t)}>
                        Editar
                      </button>
                      <button className="accion-link" onClick={() => cambiarEstado(t)}>
                        {t.estado === 'ACTIVO' ? 'Dar de baja' : 'Dar de alta'}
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
