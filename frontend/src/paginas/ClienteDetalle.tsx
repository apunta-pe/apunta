import { Plus } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import { Cargando, Mensaje } from '../componentes/Campo';
import { TablaCompras, TablaListados, TarjetasEstadoCuenta } from '../componentes/Credito';
import type { Compra, EstadoCuenta, ResumenListado } from '../tipos';
import { useCarga } from '../useCarga';

export function ClienteDetalle() {
  const { id } = useParams();
  const { datos, error } = useCarga(
    () =>
      Promise.all([
        api<EstadoCuenta>(`/estado-cuenta/${id}`),
        api<Compra[]>(`/compras?clienteId=${id}`),
        api<ResumenListado[]>(`/listados?clienteId=${id}`),
      ]),
    [id],
  );

  if (error) return <Mensaje tipo="error">{error}</Mensaje>;
  if (!datos) return <Cargando />;
  const [cuenta, compras, listados] = datos;
  const m = cuenta.cliente.moneda;

  return (
    <>
      <div className="titulo-pagina">
        <h1>
          {cuenta.cliente.nombres} {cuenta.cliente.apellidos}
          <small className="secundario"> DNI {cuenta.cliente.nroDocumento}</small>
        </h1>
        <Link className="btn-primario" to={`/compras/nueva?clienteId=${id}`}>
          <Plus size={18} aria-hidden="true" /> Apuntar compra
        </Link>
      </div>
      <section className="panel-formulario">
        <TarjetasEstadoCuenta e={cuenta} />
      </section>
      <h2>Listados de pago</h2>
      <TablaListados listados={listados} base="/listados" moneda={m} />
      <h2>Compras</h2>
      <TablaCompras compras={compras} base="/compras" moneda={m} />
    </>
  );
}
