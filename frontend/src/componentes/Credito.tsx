import { Link } from 'react-router-dom';
import { dinero, fecha, nombreModalidad, tasaFraccion } from '../formato';
import type { Compra, Cuota, EstadoCuenta, Moneda, ResumenListado, Simulacion } from '../tipos';
import { Ayuda, Dato, Insignia } from './Campo';

/** Plan de pagos por método francés vencido ordinario. */
export function TablaCronograma({ cuotas, moneda }: { cuotas: Cuota[]; moneda: Moneda }) {
  const total = (k: keyof Cuota) => cuotas.reduce((s, q) => s + Number(q[k]), 0);
  return (
    <div className="tabla-contenedor">
      <table>
        <thead>
          <tr>
            <th>N.º</th>
            <th>Vencimiento</th>
            <th className="num">Saldo inicial</th>
            <th className="num">Interés</th>
            <th className="num">Amortización</th>
            <th className="num">Cuota</th>
            <th className="num">Saldo final</th>
            {cuotas[0]?.estado && <th>Estado</th>}
          </tr>
        </thead>
        <tbody>
          {cuotas.map((q) => (
            <tr key={q.numero}>
              <td>{q.numero}</td>
              <td>{fecha(q.fechaVencimiento)}</td>
              <td className="num">{dinero(q.saldoInicial, moneda)}</td>
              <td className="num">{dinero(q.interes, moneda)}</td>
              <td className="num">{dinero(q.amortizacion, moneda)}</td>
              <td className="num">
                <strong>{dinero(q.cuota, moneda)}</strong>
              </td>
              <td className="num">{dinero(q.saldoFinal, moneda)}</td>
              {q.estado && (
                <td>
                  <Insignia estado={q.estado} />
                </td>
              )}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={3}>Totales</td>
            <td className="num">{dinero(total('interes'), moneda)}</td>
            <td className="num">{dinero(total('amortizacion'), moneda)}</td>
            <td className="num">{dinero(total('cuota'), moneda)}</td>
            <td colSpan={cuotas[0]?.estado ? 2 : 1}></td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

/** Resumen financiero de una compra (registrada o simulada). */
export function ResumenCompra({ c, moneda }: { c: Compra | Simulacion; moneda: Moneda }) {
  const cuotas = 'cuotas' in c ? (c.cuotas ?? []) : [];
  return (
    <>
      <div className="datos-grid">
        <Dato etiqueta="Modalidad" valor={nombreModalidad(c.modalidad)} />
        <Dato etiqueta="Fecha y hora de compra" valor={fecha(c.fechaHora)} />
        <Dato etiqueta="Monto a precio de lista" valor={dinero(c.montoTotal, moneda)} />
        <Dato etiqueta="TEA aplicada" valor={tasaFraccion(c.tea)} />
        <Dato etiqueta="Fecha de corte del ciclo" valor={fecha(c.fechaCorteCiclo)} />
        <Dato etiqueta="Fecha de pago del ciclo" valor={fecha(c.fechaPagoCiclo)} />
        <Dato etiqueta={c.modalidad === 'CUOTAS' ? 'Días de gracia total' : 'Días hasta el pago'} valor={`${c.diasGracia} días`} />
        {c.modalidad === 'FIN_MES' ? (
          <>
            <Dato etiqueta="Interés compensatorio" valor={dinero(c.interes, moneda)} />
            <Dato etiqueta="Total a pagar" valor={dinero(Number(c.montoTotal) + Number(c.interes ?? 0), moneda)} destacado />
          </>
        ) : (
          <>
            <Dato etiqueta="Deuda capitalizada" valor={dinero(c.montoCapitalizado, moneda)} />
            <Dato etiqueta="Cuota mensual" valor={dinero(cuotas[0]?.cuota, moneda)} destacado />
          </>
        )}
      </div>
      {c.modalidad === 'CUOTAS' && cuotas.length > 0 && (
        <>
          <h3>
            Plan de pagos <Ayuda texto="Método francés vencido ordinario con meses de 30 días: cuota constante; cada cuota paga el interés del saldo y amortiza el resto. La última cuota absorbe el redondeo." />
          </h3>
          <TablaCronograma cuotas={cuotas} moneda={moneda} />
        </>
      )}
    </>
  );
}

export function TablaListados({ listados, base, conCliente, moneda }: { listados: ResumenListado[]; base: string; conCliente?: boolean; moneda: Moneda }) {
  return (
    <div className="tabla-contenedor">
      <table>
        <thead>
          <tr>
            {conCliente && <th>Cliente</th>}
            <th>Corte</th>
            <th>Fecha de pago</th>
            <th className="num">Capital</th>
            <th className="num">Interés</th>
            <th className="num">Total</th>
            <th>Estado</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {listados.length === 0 && (
            <tr>
              <td colSpan={conCliente ? 8 : 7} className="sin-datos">
                No hay listados de pago. Se generan automáticamente cuando pasa la fecha de corte.
              </td>
            </tr>
          )}
          {listados.map((l) => (
            <tr key={l.id}>
              {conCliente && <td>{l.cliente}</td>}
              <td>{fecha(l.fechaCorte)}</td>
              <td>{fecha(l.fechaPago)}</td>
              <td className="num">{dinero(l.totalCapital, moneda)}</td>
              <td className="num">{dinero(l.totalInteres, moneda)}</td>
              <td className="num">
                <strong>{dinero(l.total, moneda)}</strong>
              </td>
              <td>
                <Insignia estado={l.estado} />
              </td>
              <td>
                <Link className="accion-link" to={`${base}/${l.id}`}>
                  {l.estado === 'PENDIENTE' && base === '/listados' ? 'Ver y cobrar' : 'Ver detalle'}
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function TablaCompras({ compras, base, moneda }: { compras: Compra[]; base: string; moneda: Moneda }) {
  return (
    <div className="tabla-contenedor">
      <table>
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Modalidad</th>
            <th className="num">Monto</th>
            <th>Pago del ciclo</th>
            <th className="num">Interés / cuota</th>
            <th>Estado</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {compras.length === 0 && (
            <tr>
              <td colSpan={7} className="sin-datos">
                No hay compras registradas.
              </td>
            </tr>
          )}
          {compras.map((c) => (
            <tr key={c.id}>
              <td>{fecha(c.fechaHora)}</td>
              <td>
                {nombreModalidad(c.modalidad)}
                {c.modalidad === 'CUOTAS' ? ` (${c.nCuotas})` : ''}
              </td>
              <td className="num">{dinero(c.montoTotal, moneda)}</td>
              <td>{fecha(c.fechaPagoCiclo)}</td>
              <td className="num">{c.modalidad === 'FIN_MES' ? dinero(c.interes, moneda) : `Capitalizado ${dinero(c.montoCapitalizado, moneda)}`}</td>
              <td>
                <Insignia estado={c.estado} />
              </td>
              <td>
                <Link className="accion-link" to={`${base}/${c.id}`}>
                  Ver detalle
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function TarjetasEstadoCuenta({ e }: { e: EstadoCuenta }) {
  const m = e.cliente.moneda;
  const uso = Number(e.limiteCredito) > 0 ? Math.min(100, (Number(e.deudaVigente) / Number(e.limiteCredito)) * 100) : 0;
  return (
    <>
      <div className="tarjetas">
        <div className="tarjeta">
          <span>Límite de crédito</span>
          <strong>{dinero(e.limiteCredito, m)}</strong>
        </div>
        <div className="tarjeta">
          <span>
            Deuda vigente <Ayuda texto="Capital pendiente: compras a fin de mes sin pagar más el capital de las cuotas pendientes. No incluye intereses futuros." />
          </span>
          <strong>{dinero(e.deudaVigente, m)}</strong>
        </div>
        <div className="tarjeta tarjeta-destacada">
          <span>Crédito disponible</span>
          <strong>{dinero(e.disponible, m)}</strong>
        </div>
      </div>
      <div className="barra-uso" aria-label={`Uso del crédito: ${uso.toFixed(0)} %`}>
        <div style={{ width: `${uso}%` }} />
      </div>
      <div className="datos-grid">
        <Dato etiqueta="TEA compensatoria" valor={tasaFraccion(e.tea)} />
        <Dato etiqueta="TEA moratoria" valor={tasaFraccion(e.teaMora)} />
        <Dato etiqueta="Corte" valor={`Día ${e.diaCorte}, ${e.horaCorte}`} />
        <Dato etiqueta="Pago" valor={`Día ${e.diaPago} de cada mes`} />
      </div>
    </>
  );
}
