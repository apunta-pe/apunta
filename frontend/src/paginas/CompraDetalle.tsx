import { ArrowLeft } from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { api } from '../api';
import { Cargando, Insignia, Mensaje } from '../componentes/Campo';
import { ResumenCompra } from '../componentes/Credito';
import { dinero, serie } from '../formato';
import { useSesion } from '../sesion';
import type { Compra } from '../tipos';
import { useCarga } from '../useCarga';

/** Detalle de una compra con su plan de pagos. `origen` es '' para la tienda y '/mi-cuenta' para el cliente. */
export function CompraDetalle({ origen = '' }: { origen?: string }) {
  const { id } = useParams();
  const { moneda } = useSesion();
  const estado = useLocation().state as { mensaje?: string } | null;
  const { datos: c, error } = useCarga(() => api<Compra>(`${origen}/compras/${id}`), [id]);

  if (error) return <Mensaje tipo="error">{error}</Mensaje>;
  if (!c) return <Cargando />;

  return (
    <>
      <div className="titulo-pagina">
        <h1>
          Compra del {c.fechaHora.slice(8, 10)}/{c.fechaHora.slice(5, 7)}/{c.fechaHora.slice(0, 4)} <Insignia estado={c.estado} />
        </h1>
        <Link className="btn-secundario" to={origen ? '/' : `/clientes/${c.clienteId}`}>
          <ArrowLeft size={18} aria-hidden="true" /> {origen ? 'Mi cuenta' : 'Cuenta del cliente'}
        </Link>
      </div>
      <Mensaje tipo="ok">{estado?.mensaje}</Mensaje>
      <section className="panel-formulario">
        <ResumenCompra c={c} moneda={moneda} numero={serie(c.id, 2)} />
      </section>
      <section className="panel-formulario">
        <h3>Productos</h3>
        <div className="tabla-contenedor">
          <table>
            <thead>
              <tr>
                <th>Producto</th>
                <th className="num">Cantidad</th>
                <th className="num">Precio de lista</th>
                <th className="num">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {c.lineas?.map((l, i) => (
                <tr key={i}>
                  <td>{l.producto}</td>
                  <td className="num">
                    {Number(l.cantidad)} {l.unidadMedida}
                  </td>
                  <td className="num">{dinero(l.precioUnitario, moneda)}</td>
                  <td className="num">{dinero(l.subtotal, moneda)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
