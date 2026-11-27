import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import { Ayuda, Campo, Cargando, Dato, Insignia, Mensaje } from '../componentes/Campo';
import { dinero, fecha, hoyLima } from '../formato';
import type { DetalleListado, Pago } from '../tipos';
import { useCarga } from '../useCarga';

/** Listado de pago de un ciclo. La tienda puede registrar el pago; el cliente solo lo consulta. */
export function ListadoDetalle({ origen = '' }: { origen?: string }) {
  const { id } = useParams();
  const [fechaPago, setFechaPago] = useState(hoyLima());
  const { datos: l, error, recargar } = useCarga(() => api<DetalleListado>(`${origen}/listados/${id}?fecha=${fechaPago}`), [id, fechaPago]);
  const [msg, setMsg] = useState({ error: '', ok: '' });
  const [enviando, setEnviando] = useState(false);
  const esTienda = origen === '';

  if (error) return <Mensaje tipo="error">{error}</Mensaje>;
  if (!l) return <Cargando />;
  const m = l.cliente.moneda;

  async function pagar(e: FormEvent) {
    e.preventDefault();
    if (!l?.aPagar) return;
    if (!confirm(`¿Registrar el pago de ${dinero(l.aPagar.total, m)} con fecha ${fecha(fechaPago)}?`)) return;
    setEnviando(true);
    try {
      const pago = await api<Pago>('/pagos', 'POST', { listadoId: l.id, fechaPago, monto: l.aPagar.total });
      setMsg({ ok: `Pago registrado: mora ${dinero(pago.interesMora, m)}, interés ${dinero(pago.interesCompensatorio, m)}, capital ${dinero(pago.capital, m)}.`, error: '' });
      recargar();
    } catch (err) {
      setMsg({ error: (err as Error).message, ok: '' });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <div className="titulo-pagina">
        <h1>
          Listado de pago al {fecha(l.fechaPago)} <Insignia estado={l.estado} />
        </h1>
        {esTienda ? (
          <Link className="btn-secundario" to={`/clientes/${l.cliente.id}`}>
            Ver cuenta del cliente
          </Link>
        ) : (
          <Link className="btn-secundario" to="/">
            Volver a mi cuenta
          </Link>
        )}
      </div>
      <Mensaje tipo="ok">{msg.ok}</Mensaje>

      <section className="panel-formulario">
        <div className="datos-grid">
          <Dato etiqueta="Cliente" valor={`${l.cliente.nombres} ${l.cliente.apellidos}`} />
          <Dato etiqueta="DNI" valor={l.cliente.nroDocumento} />
          <Dato etiqueta="Fecha de corte" valor={fecha(l.fechaCorte)} />
          <Dato etiqueta="Fecha de pago pactada" valor={fecha(l.fechaPago)} />
        </div>

        <h3>Detalle (ordenado por fecha de compra)</h3>
        <div className="tabla-contenedor">
          <table>
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Concepto</th>
                <th className="num">Capital</th>
                <th className="num">
                  Interés compensatorio <Ayuda texto="Interés por los días entre la compra y la fecha de pago (fin de mes) o interés de la cuota (método francés)." />
                </th>
                <th className="num">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {l.items.map((i) => (
                <tr key={i.id}>
                  <td>{fecha(i.fecha)}</td>
                  <td>
                    {i.compraId ? (
                      <Link to={`${origen}/compras/${i.compraId}`}>{i.concepto}</Link>
                    ) : (
                      i.concepto
                    )}
                  </td>
                  <td className="num">{dinero(i.capital, m)}</td>
                  <td className="num">{dinero(i.interes, m)}</td>
                  <td className="num">{dinero(Number(i.capital) + Number(i.interes), m)}</td>
                </tr>
              ))}
              {(l.pago?.diasMora ?? l.aPagar?.diasMora ?? 0) > 0 && (
                <tr className="fila-mora">
                  <td>{fecha(l.pago?.fechaPagoReal ?? l.aPagar?.fecha)}</td>
                  <td>Intereses por mora ({l.pago?.diasMora ?? l.aPagar?.diasMora} días de atraso)</td>
                  <td className="num">—</td>
                  <td className="num">—</td>
                  <td className="num">{dinero(l.pago?.interesMora ?? l.aPagar?.interesMora, m)}</td>
                </tr>
              )}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={2}>Total {l.pago ? 'pagado' : 'a pagar'}</td>
                <td className="num">{dinero(l.totalCapital, m)}</td>
                <td className="num">{dinero(l.totalInteres, m)}</td>
                <td className="num">
                  <strong>{dinero(l.pago?.montoPagado ?? l.aPagar?.total, m)}</strong>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      {l.pago ? (
        <section className="panel-formulario">
          <h3>Pago registrado</h3>
          <div className="datos-grid">
            <Dato etiqueta="Fecha de pago" valor={fecha(l.pago.fechaPagoReal)} />
            <Dato etiqueta="Días de mora" valor={l.pago.diasMora} />
            <Dato etiqueta="1. Interés moratorio" valor={dinero(l.pago.interesMora, m)} />
            <Dato etiqueta="2. Interés compensatorio" valor={dinero(l.pago.interesCompensatorio, m)} />
            <Dato etiqueta="3. Capital" valor={dinero(l.pago.capital, m)} />
            <Dato etiqueta="Monto pagado" valor={dinero(l.pago.montoPagado, m)} destacado />
          </div>
          <p className="nota">El pago se imputa en este orden: primero la mora, luego el interés compensatorio y por último el capital.</p>
        </section>
      ) : (
        <form className="panel-formulario" onSubmit={pagar}>
          <h3>{esTienda ? 'Registrar pago' : 'Cuánto debo pagar'}</h3>
          <div className="form-grid">
            <Campo
              etiqueta={esTienda ? 'Fecha del pago' : 'Si pago el día'}
              ayuda="Si la fecha es posterior a la fecha de pago pactada, se calcula el interés moratorio por los días de atraso (base 360) sobre el total del listado."
            >
              <input type="date" value={fechaPago} min={l.fechaCorte} max={esTienda ? hoyLima() : undefined} onChange={(e) => setFechaPago(e.target.value)} required />
            </Campo>
          </div>
          {l.aPagar && (
            <div className="datos-grid">
              <Dato etiqueta="Total del listado" valor={dinero(l.total, m)} />
              <Dato etiqueta="Días de mora" valor={l.aPagar.diasMora} />
              <Dato etiqueta="Interés moratorio" valor={dinero(l.aPagar.interesMora, m)} />
              <Dato etiqueta="Total a pagar" valor={dinero(l.aPagar.total, m)} destacado />
            </div>
          )}
          <p className="nota">No se aceptan pagos parciales: el cliente paga el total del listado (más la mora, si corresponde).</p>
          <Mensaje tipo="error">{msg.error}</Mensaje>
          {esTienda && (
            <div className="acciones-form">
              <button type="submit" className="btn-primario" disabled={enviando || fechaPago > hoyLima()}>
                {enviando ? 'Registrando…' : `Registrar pago de ${dinero(l.aPagar?.total, m)}`}
              </button>
            </div>
          )}
        </form>
      )}
    </>
  );
}
