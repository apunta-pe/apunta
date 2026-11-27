import { useState } from 'react';
import { api } from '../api';
import { Cargando, Mensaje } from '../componentes/Campo';
import { TablaListados } from '../componentes/Credito';
import { useSesion } from '../sesion';
import type { ResumenListado } from '../tipos';
import { useCarga } from '../useCarga';

export function Listados() {
  const { moneda } = useSesion();
  const { datos, error, cargando } = useCarga(() => api<ResumenListado[]>('/listados'));
  const [soloPendientes, setSoloPendientes] = useState(true);

  const visibles = (datos ?? []).filter((l) => !soloPendientes || l.estado === 'PENDIENTE');

  return (
    <>
      <div className="titulo-pagina">
        <h1>Listados de pago</h1>
      </div>
      <p className="nota">
        En cada fecha de corte el sistema genera, por cliente, el listado de lo que debe pagar en su fecha de pago: las compras a fin de mes con su interés y las cuotas
        que vencen. Si el cliente paga tarde, se agrega el interés moratorio.
      </p>
      <div className="barra-filtros">
        <label className="check">
          <input type="checkbox" checked={soloPendientes} onChange={(e) => setSoloPendientes(e.target.checked)} /> Solo pendientes de pago
        </label>
      </div>
      <Mensaje tipo="error">{error}</Mensaje>
      {cargando && !datos ? <Cargando /> : <TablaListados listados={visibles} base="/listados" conCliente moneda={moneda} />}
    </>
  );
}
