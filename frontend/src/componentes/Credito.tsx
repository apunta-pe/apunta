import { Link } from 'react-router-dom';
import { dinero, estadoListado, fecha, hoyLima, nombreModalidad, serie, tasaFraccion } from '../formato';
import type { Compra, Cuota, EstadoCuenta, Moneda, ResumenListado, Simulacion } from '../tipos';
import { Boleta } from './Boleta';
import { Ayuda, Dato, Insignia } from './Campo';

/** Plan de pagos por método francés vencido ordinario. */
export function TablaCronograma({ cuotas, moneda }: { cuotas: Cuota[]; moneda: Moneda }) {
  const total = (k: keyof Cuota) => cuotas.reduce((s, q) => s + Number(q[k]), 0);
  const conEstado = !!cuotas[0]?.estado;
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
            {conEstado && <th>Estado</th>}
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
              {conEstado && (
                <td>
                  <Insignia estado={q.estado === 'PENDIENTE' && q.fechaVencimiento < hoyLima() ? 'VENCIDO' : q.estado!} />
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
            <td colSpan={conEstado ? 2 : 1}></td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

/** La compra (registrada o simulada) como boleta, con el detalle del cálculo a un lado. */
export function ResumenCompra({ c, moneda, numero, emitida }: { c: Compra | Simulacion; moneda: Moneda; numero?: string; emitida?: boolean }) {
  const cuotas = 'cuotas' in c ? (c.cuotas ?? []) : [];
  const finMes = c.modalidad === 'FIN_MES';
  const interes = Number(c.interes ?? 0);
  const lineas = finMes
    ? [
        { concepto: 'Compra a precio de lista', monto: c.montoTotal },
        { concepto: `Interés por ${c.diasGracia} días`, monto: interes },
      ]
    : [
        { concepto: 'Compra a precio de lista', monto: c.montoTotal },
        { concepto: `Interés de ${c.diasGracia} días de gracia`, monto: Number(c.montoCapitalizado) - Number(c.montoTotal) },
        { concepto: `Deuda a pagar en ${cuotas.length} cuotas`, monto: c.montoCapitalizado ?? 0 },
      ];

  return (
    <>
      <div className="dos-columnas">
        <Boleta
          numero={numero ?? 'PRE-CUENTA'}
          referencia={`PAGO ${fecha(c.fechaPagoCiclo)}`}
          titulo={finMes ? 'Un solo pago a fin de mes' : `${cuotas.length} cuotas mensuales`}
          subtitulo={`Compra del ${fecha(c.fechaHora)}`}
          lineas={lineas}
          totalEtiqueta={finMes ? 'Total a pagar' : 'Cuota mensual'}
          total={finMes ? Number(c.montoTotal) + interes : (cuotas[0]?.cuota ?? 0)}
          moneda={moneda}
          sello={'estado' in c && c.estado === 'PAGADA' ? 'PAGADO' : undefined}
          emitida={emitida}
        />
        <div className="datos-grid">
          <Dato etiqueta="Forma de pago" valor={nombreModalidad(c.modalidad)} />
          <Dato etiqueta="TEA aplicada" valor={tasaFraccion(c.tea)} />
          <Dato etiqueta="Corte del ciclo" valor={fecha(c.fechaCorteCiclo)} />
          <Dato etiqueta={finMes ? 'Fecha de pago' : 'Fin de la gracia'} valor={fecha(c.fechaPagoCiclo)} />
          <Dato etiqueta={finMes ? 'Días hasta el pago' : 'Días de gracia total'} valor={`${c.diasGracia} días`} />
          {!finMes && <Dato etiqueta="Primera cuota" valor={fecha(cuotas[0]?.fechaVencimiento)} />}
        </div>
      </div>
      {!finMes && cuotas.length > 0 && (
        <>
          <h3>
            Plan de pagos{' '}
            <Ayuda texto="Método francés vencido ordinario con meses de 30 días: cuota constante; cada cuota paga el interés del saldo y amortiza el resto. La última cuota absorbe el redondeo." />
          </h3>
          <TablaCronograma cuotas={cuotas} moneda={moneda} />
        </>
      )}
    </>
  );
}

export function TablaListados({ listados, base, conCliente, moneda }: { listados: ResumenListado[]; base: string; conCliente?: boolean; moneda: Moneda }) {
  if (listados.length === 0) {
    return (
      <div className="vacio">
        <strong>No hay listados de pago.</strong>
        <p>Se generan solos después de cada fecha de corte, con las compras a fin de mes y las cuotas que vencen.</p>
      </div>
    );
  }
  return (
    <div className="tabla-contenedor">
      <table>
        <thead>
          <tr>
            <th>N.º</th>
            {conCliente && <th>Cliente</th>}
            <th>Fecha de pago</th>
            <th className="num">Capital</th>
            <th className="num">Interés</th>
            <th className="num">Total</th>
            <th>Estado</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {listados.map((l) => {
            const estado = estadoListado(l);
            return (
              <tr key={l.id}>
                <td className="num">{serie(l.id).replace('N.º ', '')}</td>
                {conCliente && <td>{l.cliente}</td>}
                <td>{fecha(l.fechaPago)}</td>
                <td className="num">{dinero(l.totalCapital, moneda)}</td>
                <td className="num">{dinero(l.totalInteres, moneda)}</td>
                <td className="num">
                  <strong>{dinero(l.total, moneda)}</strong>
                </td>
                <td>
                  <Insignia estado={estado} />
                </td>
                <td>
                  <Link className="accion-link" to={`${base}/${l.id}`}>
                    {l.estado === 'PENDIENTE' && base === '/listados' ? 'Cobrar' : 'Ver'}
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Listados por cobrar como boletas del talonario, vencidos primero. */
export function BoletasPorCobrar({ listados, base, moneda, accion }: { listados: ResumenListado[]; base: string; moneda: Moneda; accion: string }) {
  const orden = [...listados].sort((a, b) => (a.fechaPago < b.fechaPago ? -1 : 1));
  return (
    <div className="boletas">
      {orden.map((l) => {
        const vencido = estadoListado(l) === 'VENCIDO';
        return (
          <Boleta
            key={l.id}
            numero={serie(l.id)}
            referencia={`PAGO ${fecha(l.fechaPago)}`}
            titulo={l.cliente}
            subtitulo={vencido && l.aPagar ? `${l.aPagar.diasMora} días de atraso` : `Corte del ${fecha(l.fechaCorte)}`}
            lineas={[
              { concepto: 'Capital', monto: l.totalCapital },
              { concepto: 'Interés', monto: l.totalInteres },
              ...(vencido && l.aPagar ? [{ concepto: 'Mora a hoy', monto: l.aPagar.interesMora, mora: true }] : []),
            ]}
            totalEtiqueta={vencido ? 'Total a hoy' : 'Total'}
            total={l.aPagar?.total ?? l.total}
            moneda={moneda}
            sello={vencido ? 'VENCIDO' : undefined}
          >
            <Link className="btn-secundario btn-chico" to={`${base}/${l.id}`}>
              {accion}
            </Link>
          </Boleta>
        );
      })}
    </div>
  );
}

export function TablaCompras({ compras, base, moneda }: { compras: Compra[]; base: string; moneda: Moneda }) {
  if (compras.length === 0) {
    return (
      <div className="vacio">
        <strong>Todavía no hay compras.</strong>
        <p>Cada compra a crédito que se apunte aparecerá aquí, con su interés o su plan de cuotas.</p>
      </div>
    );
  }
  return (
    <div className="tabla-contenedor">
      <table>
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Forma de pago</th>
            <th className="num">Monto</th>
            <th>Pago del ciclo</th>
            <th className="num">Interés / deuda</th>
            <th>Estado</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {compras.map((c) => (
            <tr key={c.id}>
              <td>{fecha(c.fechaHora)}</td>
              <td>
                {nombreModalidad(c.modalidad)}
                {c.modalidad === 'CUOTAS' ? ` · ${c.nCuotas} cuotas` : ''}
              </td>
              <td className="num">{dinero(c.montoTotal, moneda)}</td>
              <td>{fecha(c.fechaPagoCiclo)}</td>
              <td className="num">{c.modalidad === 'FIN_MES' ? dinero(c.interes, moneda) : dinero(c.montoCapitalizado, moneda)}</td>
              <td>
                <Insignia estado={c.estado} />
              </td>
              <td>
                <Link className="accion-link" to={`${base}/${c.id}`}>
                  Ver
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Crédito del cliente: lo disponible en grande, el uso del límite y las condiciones. */
export function TarjetasEstadoCuenta({ e }: { e: EstadoCuenta }) {
  const m = e.cliente.moneda;
  const uso = Number(e.limiteCredito) > 0 ? Math.min(100, (Number(e.deudaVigente) / Number(e.limiteCredito)) * 100) : 0;
  return (
    <div className="credito">
      <div className="credito-disponible">
        <span>Crédito disponible</span>
        <strong>{dinero(e.disponible, m)}</strong>
        <div className={`barra-uso ${uso >= 80 ? 'alto' : ''}`} role="img" aria-label={`Usa el ${uso.toFixed(0)} % de su límite`}>
          <div style={{ width: `${uso}%` }} />
        </div>
        <div className="barra-leyenda">
          <span className="con-ayuda">
            Debe <b>{dinero(e.deudaVigente, m)}</b>{' '}
            <Ayuda texto="Deuda vigente: capital pendiente de las compras a fin de mes sin pagar y de las cuotas pendientes. No incluye intereses futuros." />
          </span>
          <span>
            Límite <b>{dinero(e.limiteCredito, m)}</b>
          </span>
        </div>
      </div>
      <div className="datos-grid">
        <Dato etiqueta="Interés (TEA)" valor={tasaFraccion(e.tea)} />
        <Dato etiqueta="Mora (TEA)" valor={tasaFraccion(e.teaMora)} />
        <Dato etiqueta="Corte" valor={`Día ${e.diaCorte}, ${e.horaCorte}`} />
        <Dato etiqueta="Pago" valor={`Día ${e.diaPago} de cada mes`} />
      </div>
    </div>
  );
}
