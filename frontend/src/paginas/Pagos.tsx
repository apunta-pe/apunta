import { Link } from 'react-router-dom';
import { api } from '../api';
import { Cargando, Mensaje } from '../componentes/Campo';
import { dinero, fecha } from '../formato';
import { useSesion } from '../sesion';
import type { FilaPago } from '../tipos';
import { useCarga } from '../useCarga';

export function Pagos() {
  const { moneda } = useSesion();
  const { datos, error, cargando } = useCarga(() => api<FilaPago[]>('/pagos'));

  return (
    <>
      <div className="titulo-pagina">
        <h1>Pagos registrados</h1>
        <Link className="btn-primario" to="/listados">
          Cobrar un listado
        </Link>
      </div>
      <Mensaje tipo="error">{error}</Mensaje>
      {cargando && !datos ? (
        <Cargando />
      ) : (
        <div className="tabla-contenedor">
          <table>
            <thead>
              <tr>
                <th>Fecha de pago</th>
                <th>Cliente</th>
                <th>Pago pactado</th>
                <th className="num">Días de mora</th>
                <th className="num">Mora</th>
                <th className="num">Interés</th>
                <th className="num">Capital</th>
                <th className="num">Total pagado</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {datos?.length === 0 && (
                <tr>
                  <td colSpan={9} className="sin-datos">
                    Todavía no hay pagos registrados.
                  </td>
                </tr>
              )}
              {datos?.map(({ pago, cliente, fechaPagoPactada }) => (
                <tr key={pago.id}>
                  <td>{fecha(pago.fechaPagoReal)}</td>
                  <td>{cliente}</td>
                  <td>{fecha(fechaPagoPactada)}</td>
                  <td className="num">{pago.diasMora}</td>
                  <td className="num">{dinero(pago.interesMora, moneda)}</td>
                  <td className="num">{dinero(pago.interesCompensatorio, moneda)}</td>
                  <td className="num">{dinero(pago.capital, moneda)}</td>
                  <td className="num">
                    <strong>{dinero(pago.montoPagado, moneda)}</strong>
                  </td>
                  <td>
                    <Link className="accion-link" to={`/listados/${pago.listadoId}`}>
                      Ver listado
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
