import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { Campo, Cargando, Mensaje } from '../componentes/Campo';
import { ResumenCompra } from '../componentes/Credito';
import { ahoraLima, dinero } from '../formato';
import { useSesion } from '../sesion';
import type { Cliente, Compra, EstadoCuenta, Modalidad, Producto, Simulacion } from '../tipos';
import { useCarga } from '../useCarga';

interface Linea {
  productoId: string;
  cantidad: string;
}

export function NuevaCompra() {
  const { moneda } = useSesion();
  const navegar = useNavigate();
  const [params] = useSearchParams();
  const maestros = useCarga(() => Promise.all([api<Cliente[]>('/clientes?estado=ACTIVO'), api<Producto[]>('/productos?estado=ACTIVO')]));
  const [clienteId, setClienteId] = useState(params.get('clienteId') ?? '');
  const [lineas, setLineas] = useState<Linea[]>([{ productoId: '', cantidad: '1' }]);
  const [modalidad, setModalidad] = useState<Modalidad>('FIN_MES');
  const [nCuotas, setNCuotas] = useState('3');
  const [otraFecha, setOtraFecha] = useState(false);
  const [fechaHora, setFechaHora] = useState(ahoraLima());
  const [simulacion, setSimulacion] = useState<Simulacion | null>(null);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const cuenta = useCarga(() => (clienteId ? api<EstadoCuenta>(`/estado-cuenta/${clienteId}`) : Promise.resolve(null)), [clienteId]);

  if (!maestros.datos) return maestros.error ? <Mensaje tipo="error">{maestros.error}</Mensaje> : <Cargando />;
  const [clientes, productos] = maestros.datos;
  const porId = new Map(productos.map((p) => [String(p.id), p]));
  const cliente = clientes.find((c) => String(c.id) === clienteId);
  const disponibles = productos.filter((p) => p.modalidadVenta === 'AMBAS' || p.modalidadVenta === modalidad);
  const total = lineas.reduce((s, l) => s + Number(porId.get(l.productoId)?.precioLista ?? 0) * Number(l.cantidad || 0), 0);

  const invalidar = () => setSimulacion(null);
  const cambiarLinea = (i: number, cambio: Partial<Linea>) => {
    setLineas((ls) => ls.map((l, k) => (k === i ? { ...l, ...cambio } : l)));
    invalidar();
  };

  const cuerpo = () => ({
    clienteId: Number(clienteId),
    items: lineas.filter((l) => l.productoId).map((l) => ({ productoId: Number(l.productoId), cantidad: l.cantidad })),
    modalidad,
    nCuotas: modalidad === 'CUOTAS' ? Number(nCuotas) : 1,
    ...(otraFecha ? { fechaHora } : {}),
  });

  async function simular(e: FormEvent) {
    e.preventDefault();
    setError('');
    try {
      setSimulacion(await api<Simulacion>('/compras/simular', 'POST', cuerpo()));
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function confirmar() {
    setEnviando(true);
    setError('');
    try {
      const compra = await api<Compra>('/compras', 'POST', cuerpo());
      navegar(`/compras/${compra.id}`, { state: { mensaje: 'Compra registrada.' } });
    } catch (err) {
      setError((err as Error).message);
      setSimulacion(null);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <div className="titulo-pagina">
        <h1>Nueva compra a crédito</h1>
      </div>

      <form className="panel-formulario" onSubmit={simular}>
        <h3>Cliente y modalidad</h3>
        <div className="form-grid">
          <Campo etiqueta="Cliente" ayuda="Cliente que compra a crédito. Solo aparecen los clientes activos." ancho="doble">
            <select
              value={clienteId}
              onChange={(e) => {
                setClienteId(e.target.value);
                invalidar();
              }}
              required
            >
              <option value="">Seleccione…</option>
              {clientes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.apellidos}, {c.nombres} — DNI {c.nroDocumento}
                </option>
              ))}
            </select>
          </Campo>
          <Campo
            etiqueta="Forma de pago"
            ayuda="Fin de mes: un solo pago en la fecha de pago, con interés por los días transcurridos. En cuotas: método francés; desde la compra hasta la primera fecha de pago hay gracia total y el interés se capitaliza."
          >
            <select
              value={modalidad}
              onChange={(e) => {
                setModalidad(e.target.value as Modalidad);
                invalidar();
              }}
            >
              <option value="FIN_MES">Fin de mes (un solo pago)</option>
              <option value="CUOTAS">En cuotas mensuales</option>
            </select>
          </Campo>
          {modalidad === 'CUOTAS' && (
            <Campo etiqueta="Número de cuotas" ayuda={`Meses en que se pagará la compra. Máximo permitido para este cliente: ${cliente?.maxMeses ?? '—'}.`}>
              <input
                type="number"
                min="1"
                max={cliente?.maxMeses ?? 36}
                value={nCuotas}
                onChange={(e) => {
                  setNCuotas(e.target.value);
                  invalidar();
                }}
                required
              />
            </Campo>
          )}
          <Campo etiqueta="Fecha de la compra" ayuda="Por defecto, ahora. Use otra fecha solo para registrar una compra anotada antes (no puede ser futura).">
            <select
              value={otraFecha ? 'OTRA' : 'AHORA'}
              onChange={(e) => {
                setOtraFecha(e.target.value === 'OTRA');
                invalidar();
              }}
            >
              <option value="AHORA">Ahora</option>
              <option value="OTRA">Otra fecha y hora</option>
            </select>
          </Campo>
          {otraFecha && (
            <Campo etiqueta="Fecha y hora" ayuda="Fecha y hora (Lima) en que se hizo la compra. Define el ciclo: si es posterior a la hora de corte, se paga el mes siguiente.">
              <input
                type="datetime-local"
                value={fechaHora}
                max={ahoraLima()}
                onChange={(e) => {
                  setFechaHora(e.target.value);
                  invalidar();
                }}
                required
              />
            </Campo>
          )}
        </div>

        {cuenta.datos && (
          <p className="nota">
            Crédito disponible de {cuenta.datos.cliente.nombres}: <strong>{dinero(cuenta.datos.disponible, moneda)}</strong> de {dinero(cuenta.datos.limiteCredito, moneda)}.
          </p>
        )}

        <h3>Productos</h3>
        {lineas.map((l, i) => {
          const p = porId.get(l.productoId);
          return (
            <div className="linea-compra" key={i}>
              <Campo etiqueta={`Producto ${i + 1}`} ayuda="Producto o servicio. Solo aparecen los que se pueden vender con la forma de pago elegida." ancho="doble">
                <select value={l.productoId} onChange={(e) => cambiarLinea(i, { productoId: e.target.value })} required={i === 0}>
                  <option value="">Seleccione…</option>
                  {disponibles.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.nombre} {x.marca && `(${x.marca})`} — {dinero(x.precioLista, moneda)} / {x.unidadMedida}
                    </option>
                  ))}
                </select>
              </Campo>
              <Campo etiqueta="Cantidad" ayuda={`Cantidad en ${p?.unidadMedida ?? 'la unidad del producto'}. Admite hasta 2 decimales (ej.: 1.5 kg).`}>
                <input type="number" min="0.01" step="0.01" value={l.cantidad} onChange={(e) => cambiarLinea(i, { cantidad: e.target.value })} required />
              </Campo>
              <div className="subtotal">{dinero(Number(p?.precioLista ?? 0) * Number(l.cantidad || 0), moneda)}</div>
              {lineas.length > 1 && (
                <button
                  type="button"
                  className="accion-link"
                  onClick={() => {
                    setLineas((ls) => ls.filter((_, k) => k !== i));
                    invalidar();
                  }}
                >
                  Quitar
                </button>
              )}
            </div>
          );
        })}
        <button type="button" className="btn-secundario btn-chico" onClick={() => setLineas((ls) => [...ls, { productoId: '', cantidad: '1' }])}>
          + Agregar producto
        </button>
        <p className="total-compra">
          Total a precio de lista: <strong>{dinero(total, moneda)}</strong>
        </p>

        <Mensaje tipo="error">{error}</Mensaje>
        <div className="acciones-form">
          <button type="submit" className="btn-primario">
            Calcular {modalidad === 'CUOTAS' ? 'plan de pagos' : 'interés'}
          </button>
        </div>
      </form>

      {simulacion && (
        <section className="panel-formulario">
          <h2>Revise antes de confirmar</h2>
          <ResumenCompra c={simulacion} moneda={moneda} />
          <div className="acciones-form">
            <button className="btn-secundario" onClick={invalidar}>
              Modificar
            </button>
            <button className="btn-primario" onClick={confirmar} disabled={enviando}>
              {enviando ? 'Registrando…' : 'Confirmar compra'}
            </button>
          </div>
        </section>
      )}
    </>
  );
}
