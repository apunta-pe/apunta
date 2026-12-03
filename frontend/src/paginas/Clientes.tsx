import { useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { Campo, Cargando, Insignia, Mensaje } from '../componentes/Campo';
import { dinero } from '../formato';
import { useSesion } from '../sesion';
import type { Cliente } from '../tipos';
import { useCarga } from '../useCarga';

const vacio = {
  nroDocumento: '',
  nombres: '',
  apellidos: '',
  telefono: '',
  direccion: '',
  tipoTasa: 'EFECTIVA',
  tasa: '',
  capitalizacionDias: '30',
  tipoTasaMora: 'EFECTIVA',
  tasaMora: '',
  capitalizacionMoraDias: '30',
  limiteCredito: '',
  maxMeses: '3',
  diaCorte: '20',
  horaCorte: '23:59',
  diaPago: '26',
  pactoCapitalizacion: true,
  conAcceso: false,
  username: '',
  password: '',
  correo: '',
};
type Form = typeof vacio;

function aFormulario(c: Cliente): Form {
  return {
    ...vacio,
    nroDocumento: c.nroDocumento,
    nombres: c.nombres,
    apellidos: c.apellidos,
    telefono: c.telefono,
    direccion: c.direccion,
    tipoTasa: c.tipoTasa,
    tasa: String(Number(c.tasa)),
    capitalizacionDias: String(c.capitalizacionDias ?? 30),
    tipoTasaMora: c.tipoTasaMora,
    tasaMora: String(Number(c.tasaMora)),
    capitalizacionMoraDias: String(c.capitalizacionMoraDias ?? 30),
    limiteCredito: String(Number(c.limiteCredito)),
    maxMeses: String(c.maxMeses),
    diaCorte: String(c.diaCorte),
    horaCorte: c.horaCorte,
    diaPago: String(c.diaPago),
    pactoCapitalizacion: c.pactoCapitalizacion,
  };
}

function aCuerpo(f: Form, nuevo: boolean) {
  return {
    nroDocumento: f.nroDocumento,
    nombres: f.nombres,
    apellidos: f.apellidos,
    telefono: f.telefono,
    direccion: f.direccion,
    tipoTasa: f.tipoTasa,
    tasa: f.tasa,
    capitalizacionDias: f.tipoTasa === 'NOMINAL' ? Number(f.capitalizacionDias) : null,
    tipoTasaMora: f.tipoTasaMora,
    tasaMora: f.tasaMora,
    capitalizacionMoraDias: f.tipoTasaMora === 'NOMINAL' ? Number(f.capitalizacionMoraDias) : null,
    limiteCredito: f.limiteCredito,
    maxMeses: Number(f.maxMeses),
    diaCorte: Number(f.diaCorte),
    horaCorte: f.horaCorte,
    diaPago: Number(f.diaPago),
    pactoCapitalizacion: f.pactoCapitalizacion,
    ...(nuevo && f.conAcceso ? { acceso: { username: f.username, password: f.password, correo: f.correo } } : {}),
  };
}

export function Clientes() {
  const { moneda } = useSesion();
  const { datos, error, cargando, recargar } = useCarga(() => api<Cliente[]>('/clientes'));
  const [form, setForm] = useState<Form>(vacio);
  const [editando, setEditando] = useState<number | null>(null);
  const [abierto, setAbierto] = useState(false);
  const [filtro, setFiltro] = useState('');
  const [msg, setMsg] = useState({ error: '', ok: '' });

  const cambiar = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));

  function abrir(c?: Cliente) {
    setForm(c ? aFormulario(c) : vacio);
    setEditando(c?.id ?? null);
    setAbierto(true);
    setMsg({ error: '', ok: '' });
  }

  async function guardar(e: FormEvent) {
    e.preventDefault();
    try {
      if (editando) await api(`/clientes/${editando}`, 'PUT', aCuerpo(form, false));
      else await api('/clientes', 'POST', aCuerpo(form, true));
      setAbierto(false);
      setMsg({ error: '', ok: editando ? 'Cliente actualizado. Las nuevas condiciones se aplican a las compras futuras.' : 'Cliente registrado.' });
      recargar();
    } catch (err) {
      setMsg({ error: (err as Error).message, ok: '' });
    }
  }

  async function cambiarEstado(c: Cliente) {
    const estado = c.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';
    if (estado === 'INACTIVO' && !confirm(`¿Dar de baja a ${c.nombres} ${c.apellidos}? No podrá hacer nuevas compras a crédito.`)) return;
    try {
      await api(`/clientes/${c.id}/estado`, 'PATCH', { estado });
      recargar();
    } catch (err) {
      setMsg({ error: (err as Error).message, ok: '' });
    }
  }

  const texto = filtro.trim().toLowerCase();
  const visibles = (datos ?? []).filter((c) => !texto || `${c.nroDocumento} ${c.nombres} ${c.apellidos}`.toLowerCase().includes(texto));

  return (
    <>
      <div className="titulo-pagina">
        <h1>Clientes</h1>
        <button className="btn-primario" onClick={() => abrir()}>
          <Plus size={18} aria-hidden="true" /> Nuevo cliente
        </button>
      </div>
      <Mensaje tipo="ok">{msg.ok}</Mensaje>
      {!abierto && <Mensaje tipo="error">{msg.error}</Mensaje>}

      {abierto && (
        <form className="panel-formulario" onSubmit={guardar}>
          <h2>{editando ? 'Editar cliente' : 'Nuevo cliente'}</h2>
          <h3>Datos generales</h3>
          <div className="form-grid">
            <Campo etiqueta="DNI" ayuda="Documento Nacional de Identidad: exactamente 8 dígitos. No puede repetirse en la tienda.">
              <input value={form.nroDocumento} onChange={(e) => cambiar('nroDocumento', e.target.value)} maxLength={8} inputMode="numeric" required />
            </Campo>
            <Campo etiqueta="Nombres" ayuda="Nombres del cliente.">
              <input value={form.nombres} onChange={(e) => cambiar('nombres', e.target.value)} required />
            </Campo>
            <Campo etiqueta="Apellidos" ayuda="Apellidos del cliente.">
              <input value={form.apellidos} onChange={(e) => cambiar('apellidos', e.target.value)} required />
            </Campo>
            <Campo etiqueta="Teléfono" ayuda="Para recordarle sus fechas de pago (opcional).">
              <input value={form.telefono} onChange={(e) => cambiar('telefono', e.target.value)} />
            </Campo>
            <Campo etiqueta="Dirección" ayuda="Dónde vive el cliente, dentro de la zona de la tienda (opcional)." ancho="completo">
              <input value={form.direccion} onChange={(e) => cambiar('direccion', e.target.value)} />
            </Campo>
          </div>

          <h3>Condiciones del crédito</h3>
          <div className="form-grid">
            <Campo etiqueta="Tipo de tasa" ayuda="Efectiva: ya incluye la capitalización (TEA). Nominal: tasa anual que se capitaliza cada cierto número de días (TNA).">
              <select value={form.tipoTasa} onChange={(e) => cambiar('tipoTasa', e.target.value)}>
                <option value="EFECTIVA">Efectiva anual (TEA)</option>
                <option value="NOMINAL">Nominal anual (TNA)</option>
              </select>
            </Campo>
            <Campo etiqueta="Tasa de interés (%)" ayuda="Porcentaje anual pactado con el cliente, base 360 días. Se usa con hasta 7 decimales. Ej.: 36 = 36 % anual.">
              <input type="number" min="0.0000001" step="0.0000001" value={form.tasa} onChange={(e) => cambiar('tasa', e.target.value)} required />
            </Campo>
            {form.tipoTasa === 'NOMINAL' && (
              <Campo etiqueta="Capitalización (días)" ayuda="Cada cuántos días se capitalizan los intereses de la tasa nominal. 30 = mensual, 1 = diaria.">
                <input type="number" min="1" max="360" value={form.capitalizacionDias} onChange={(e) => cambiar('capitalizacionDias', e.target.value)} required />
              </Campo>
            )}
            <Campo etiqueta="Tipo de tasa moratoria" ayuda="Tipo de la tasa que se cobra por los días de atraso.">
              <select value={form.tipoTasaMora} onChange={(e) => cambiar('tipoTasaMora', e.target.value)}>
                <option value="EFECTIVA">Efectiva anual (TEA)</option>
                <option value="NOMINAL">Nominal anual (TNA)</option>
              </select>
            </Campo>
            <Campo etiqueta="Tasa moratoria (%)" ayuda="Porcentaje anual que se cobra sobre el total vencido por cada día de atraso. Aparece como un ítem aparte en el listado.">
              <input type="number" min="0.0000001" step="0.0000001" value={form.tasaMora} onChange={(e) => cambiar('tasaMora', e.target.value)} required />
            </Campo>
            {form.tipoTasaMora === 'NOMINAL' && (
              <Campo etiqueta="Capitalización de mora (días)" ayuda="Cada cuántos días se capitaliza la tasa moratoria nominal.">
                <input type="number" min="1" max="360" value={form.capitalizacionMoraDias} onChange={(e) => cambiar('capitalizacionMoraDias', e.target.value)} required />
              </Campo>
            )}
            <Campo etiqueta={`Límite de crédito (${moneda === 'USD' ? 'US$' : 'S/'})`} ayuda="Deuda máxima que puede tener el cliente. El sistema rechaza las compras que lo superen.">
              <input type="number" min="0.01" step="0.01" value={form.limiteCredito} onChange={(e) => cambiar('limiteCredito', e.target.value)} required />
            </Campo>
            <Campo etiqueta="Máximo de meses" ayuda="Número máximo de cuotas mensuales que se le pueden dar (1 a 36).">
              <input type="number" min="1" max="36" value={form.maxMeses} onChange={(e) => cambiar('maxMeses', e.target.value)} required />
            </Campo>
            <Campo etiqueta="Día de corte" ayuda="Día del mes en que se cierra la cuenta. Las compras hasta ese día y hora se pagan en la fecha de pago siguiente; las posteriores, al mes siguiente. Si el mes no tiene ese día, se usa el último.">
              <input type="number" min="1" max="31" value={form.diaCorte} onChange={(e) => cambiar('diaCorte', e.target.value)} required />
            </Campo>
            <Campo etiqueta="Hora de corte" ayuda="Hora del día de corte hasta la que una compra entra al ciclo del mes.">
              <input type="time" value={form.horaCorte} onChange={(e) => cambiar('horaCorte', e.target.value)} required />
            </Campo>
            <Campo etiqueta="Día de pago" ayuda="Día de cada mes en que el cliente se compromete a pagar. Debe ser distinto del día de corte. Si el mes no tiene ese día, se usa el último.">
              <input type="number" min="1" max="31" value={form.diaPago} onChange={(e) => cambiar('diaPago', e.target.value)} required />
            </Campo>
            <Campo
              etiqueta="Pacta capitalización"
              ayuda="Necesario para comprar en cuotas: entre la compra y la primera fecha de pago hay un periodo de gracia total y sus intereses se suman a la deuda (art. 1249 del Código Civil exige pactarlo)."
            >
              <select value={form.pactoCapitalizacion ? 'SI' : 'NO'} onChange={(e) => cambiar('pactoCapitalizacion', e.target.value === 'SI')}>
                <option value="SI">Sí, el cliente lo aceptó</option>
                <option value="NO">No (solo fin de mes)</option>
              </select>
            </Campo>
          </div>

          {!editando && (
            <>
              <h3>Acceso del cliente (opcional)</h3>
              <div className="form-grid">
                <Campo etiqueta="Dar acceso" ayuda="Si el cliente tendrá usuario y clave para consultar su saldo, compras y listados de pago.">
                  <select value={form.conAcceso ? 'SI' : 'NO'} onChange={(e) => cambiar('conAcceso', e.target.value === 'SI')}>
                    <option value="NO">No</option>
                    <option value="SI">Sí</option>
                  </select>
                </Campo>
                {form.conAcceso && (
                  <>
                    <Campo etiqueta="Usuario" ayuda="Usuario del cliente: 4 a 30 caracteres, sin espacios.">
                      <input value={form.username} onChange={(e) => cambiar('username', e.target.value)} autoComplete="off" required />
                    </Campo>
                    <Campo etiqueta="Clave" ayuda="Clave inicial del cliente, de al menos 8 caracteres.">
                      <input type="password" value={form.password} onChange={(e) => cambiar('password', e.target.value)} autoComplete="new-password" required />
                    </Campo>
                    <Campo etiqueta="Correo" ayuda="Correo del cliente. Ahí le llega el código de 6 dígitos cada vez que ingresa y el código para cambiar su clave.">
                      <input type="email" value={form.correo} onChange={(e) => cambiar('correo', e.target.value)} autoComplete="off" required />
                    </Campo>
                  </>
                )}
              </div>
            </>
          )}

          <Mensaje tipo="error">{msg.error}</Mensaje>
          <div className="acciones-form">
            <button type="button" className="btn-secundario" onClick={() => setAbierto(false)}>
              Cancelar
            </button>
            <button type="submit" className="btn-primario">
              {editando ? 'Guardar cambios' : 'Registrar cliente'}
            </button>
          </div>
        </form>
      )}

      <div className="barra-filtros">
        <input className="buscador" placeholder="Buscar por DNI o nombre…" value={filtro} onChange={(e) => setFiltro(e.target.value)} aria-label="Buscar cliente" />
      </div>

      {cargando && !datos ? (
        <Cargando />
      ) : (
        <>
          <Mensaje tipo="error">{error}</Mensaje>
          <div className="tabla-contenedor">
            <table>
              <thead>
                <tr>
                  <th>DNI</th>
                  <th>Cliente</th>
                  <th>Tasa</th>
                  <th>Límite</th>
                  <th>Corte / pago</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {visibles.length === 0 && (
                  <tr>
                    <td colSpan={7} className="sin-datos">
                      {datos?.length ? 'Ningún cliente coincide con la búsqueda.' : 'Todavía no hay clientes registrados.'}
                    </td>
                  </tr>
                )}
                {visibles.map((c) => (
                  <tr key={c.id}>
                    <td>{c.nroDocumento}</td>
                    <td>
                      <Link to={`/clientes/${c.id}`}>
                        {c.apellidos}, {c.nombres}
                      </Link>
                      {c.usuario && <small className="secundario">Usuario: {c.usuario}</small>}
                    </td>
                    <td>
                      {c.tipoTasa === 'NOMINAL' ? 'TNA' : 'TEA'} {Number(c.tasa)} %
                    </td>
                    <td className="num">{dinero(c.limiteCredito, c.moneda)}</td>
                    <td>
                      Día {c.diaCorte} / día {c.diaPago}
                    </td>
                    <td>
                      <Insignia estado={c.estado} />
                    </td>
                    <td className="acciones">
                      <Link className="accion-link" to={`/clientes/${c.id}`}>
                        Cuenta
                      </Link>
                      <button className="accion-link" onClick={() => abrir(c)}>
                        Editar
                      </button>
                      <button className="accion-link" onClick={() => cambiarEstado(c)}>
                        {c.estado === 'ACTIVO' ? 'Dar de baja' : 'Dar de alta'}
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
