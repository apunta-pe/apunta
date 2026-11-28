import { api } from '../api';
import { Cargando, Mensaje } from '../componentes/Campo';
import { BoletasPorCobrar, TablaCompras, TablaListados, TarjetasEstadoCuenta } from '../componentes/Credito';
import { dinero, fecha, hoyLima } from '../formato';
import type { Compra, EstadoCuenta, ResumenListado } from '../tipos';
import { useCarga } from '../useCarga';

/** Pantalla del cliente: su saldo, próximas cuotas, listados de pago y compras. */
export function MiCuenta() {
  const { datos, error } = useCarga(() =>
    Promise.all([api<EstadoCuenta>('/mi-cuenta'), api<ResumenListado[]>('/mi-cuenta/listados'), api<Compra[]>('/mi-cuenta/compras')]),
  );
  if (error) return <Mensaje tipo="error">{error}</Mensaje>;
  if (!datos) return <Cargando />;
  const [cuenta, listados, compras] = datos;
  const m = cuenta.cliente.moneda;
  const pendientes = listados.filter((l) => l.estado === 'PENDIENTE');
  const masAntiguo = pendientes[pendientes.length - 1];
  const vencido = masAntiguo && masAntiguo.fechaPago < hoyLima();

  return (
    <>
      <div className="titulo-pagina">
        <h1>Hola, {cuenta.cliente.nombres}</h1>
      </div>
      {pendientes.length > 0 && (
        <Mensaje tipo="info">
          Tiene {pendientes.length === 1 ? 'un listado' : `${pendientes.length} listados`} por pagar. El más antiguo {vencido ? 'venció' : 'vence'} el{' '}
          {fecha(masAntiguo.fechaPago)} por {dinero(masAntiguo.total, m)}
          {vencido ? ': mientras no se pague, sigue sumando interés moratorio.' : '.'}
        </Mensaje>
      )}
      <section className="panel-formulario">
        <TarjetasEstadoCuenta e={cuenta} />
      </section>
      {cuenta.proximasCuotas.length > 0 && (
        <>
          <h2>Próximas cuotas</h2>
          <div className="tabla-contenedor">
            <table>
              <thead>
                <tr>
                  <th>Vencimiento</th>
                  <th>Cuota</th>
                  <th className="num">Monto</th>
                </tr>
              </thead>
              <tbody>
                {cuenta.proximasCuotas.map((q) => (
                  <tr key={`${q.compraId}-${q.numero}`}>
                    <td>{fecha(q.fechaVencimiento)}</td>
                    <td>N.º {q.numero}</td>
                    <td className="num">{dinero(q.cuota, m)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {pendientes.length > 0 && (
        <>
          <h2>Por pagar</h2>
          <BoletasPorCobrar listados={pendientes} base="/mi-cuenta/listados" moneda={m} accion="Ver detalle" />
        </>
      )}
      <h2>Todos mis listados</h2>
      <TablaListados listados={listados} base="/mi-cuenta/listados" moneda={m} />
      <h2>Mis compras</h2>
      <TablaCompras compras={compras} base="/mi-cuenta/compras" moneda={m} />
    </>
  );
}
