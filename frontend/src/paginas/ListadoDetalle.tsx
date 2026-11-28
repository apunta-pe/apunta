import { useState, type FormEvent } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import { Boleta } from '../componentes/Boleta';
import { Campo, Cargando, Dato, Mensaje } from '../componentes/Campo';
import { dinero, estadoListado, fecha, hoyLima, serie } from '../formato';
import type { DetalleListado, Pago } from '../tipos';
import { useCarga } from '../useCarga';

/** Listado de pago de un ciclo. La tienda registra el pago; el cliente solo lo consulta. */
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
  const diasMora = l.pago?.diasMora ?? l.aPagar?.diasMora ?? 0;
  const mora = l.pago?.interesMora ?? l.aPagar?.interesMora ?? '0';
  const estado = estadoListado(l);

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
          {l.cliente.nombres} {l.cliente.apellidos}
          <span className="fecha-hoy">Listado de pago al {fecha(l.fechaPago)}</span>
        </h1>
        <Link className="btn-secundario" to={esTienda ? `/clientes/${l.cliente.id}` : '/'}>
          <ArrowLeft size={18} aria-hidden="true" /> {esTienda ? 'Cuenta del cliente' : 'Mi cuenta'}
        </Link>
      </div>
      <Mensaje tipo="ok">{msg.ok}</Mensaje>

      <div className="dos-columnas">
        <div>
          <Boleta
            numero={serie(l.id)}
            referencia={`CORTE ${fecha(l.fechaCorte)}`}
            titulo={`Pago del ${fecha(l.fechaPago)}`}
            subtitulo={`DNI ${l.cliente.nroDocumento} · compras ordenadas por fecha`}
            lineas={[
              ...l.items.map((i) => ({
                concepto: (
                  <>
                    {i.compraId ? <Link to={`${origen}/compras/${i.compraId}`}>{i.concepto}</Link> : i.concepto}
                    <span className="secundario">
                      {fecha(i.fecha)} · capital {dinero(i.capital, m)} + interés {dinero(i.interes, m)}
                    </span>
                  </>
                ),
                monto: Number(i.capital) + Number(i.interes),
              })),
              ...(diasMora > 0 ? [{ concepto: `Interés por mora, ${diasMora} días de atraso`, monto: mora, mora: true }] : []),
            ]}
            totalEtiqueta={l.pago ? 'Total pagado' : 'Total a pagar'}
            total={l.pago?.montoPagado ?? l.aPagar?.total ?? l.total}
            moneda={m}
            sello={estado === 'PAGADO' ? 'PAGADO' : estado === 'VENCIDO' ? 'VENCIDO' : undefined}
          />
        </div>

        {l.pago ? (
          <section className="panel pegajoso">
            <h3>Pago registrado el {fecha(l.pago.fechaPagoReal)}</h3>
            <p className="nota">El pago se aplica en este orden: primero la mora, luego el interés y al final el capital.</p>
            <div className="datos-grid">
              <Dato etiqueta="1. Mora" valor={dinero(l.pago.interesMora, m)} />
              <Dato etiqueta="2. Interés" valor={dinero(l.pago.interesCompensatorio, m)} />
              <Dato etiqueta="3. Capital" valor={dinero(l.pago.capital, m)} />
              <Dato etiqueta="Días de mora" valor={l.pago.diasMora} />
              <Dato etiqueta="Monto pagado" valor={dinero(l.pago.montoPagado, m)} destacado />
            </div>
          </section>
        ) : (
          <form className="panel pegajoso" onSubmit={pagar}>
            <h3>{esTienda ? 'Cobrar' : 'Cuánto debo pagar'}</h3>
            <div className="form-grid">
              <Campo
                etiqueta={esTienda ? 'Fecha del pago' : 'Si pago el día'}
                ayuda="Si la fecha es posterior a la fecha de pago pactada, se suma el interés moratorio por los días de atraso (base 360) sobre el total del listado."
                ancho="completo"
              >
                <input type="date" value={fechaPago} min={l.fechaCorte} max={esTienda ? hoyLima() : undefined} onChange={(e) => setFechaPago(e.target.value)} required />
              </Campo>
            </div>
            <p className="nota" style={{ marginTop: 16 }}>
              La boleta se recalcula con esta fecha. No se aceptan pagos parciales: se paga el total, con la mora si corresponde.
            </p>
            <Mensaje tipo="error">{msg.error}</Mensaje>
            {esTienda && (
              <button type="submit" className="btn-primario btn-ancho" disabled={enviando || fechaPago > hoyLima()}>
                {enviando ? 'Registrando…' : `Cobrar ${dinero(l.aPagar?.total, m)}`}
              </button>
            )}
          </form>
        )}
      </div>
    </>
  );
}
