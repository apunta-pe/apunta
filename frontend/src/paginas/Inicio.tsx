import { Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { Cargando, Mensaje } from '../componentes/Campo';
import { BoletasPorCobrar } from '../componentes/Credito';
import { dinero, estadoListado } from '../formato';
import { useSesion } from '../sesion';
import type { Cliente, ResumenListado, Tienda } from '../tipos';
import { useCarga } from '../useCarga';
import { MiCuenta } from './MiCuenta';

const hoyLargo = () =>
  new Intl.DateTimeFormat('es-PE', { timeZone: 'America/Lima', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());

const saludo = () => {
  const h = Number(new Intl.DateTimeFormat('es-PE', { timeZone: 'America/Lima', hour: 'numeric', hourCycle: 'h23' }).format(new Date()));
  return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
};

const nombre = (username: string) => username.charAt(0).toUpperCase() + username.slice(1);

function InicioSistema() {
  const { usuario } = useSesion();
  const { datos, error } = useCarga(() => api<Tienda[]>('/tiendas'));
  if (error) return <Mensaje tipo="error">{error}</Mensaje>;
  if (!datos) return <Cargando />;
  const activas = datos.filter((t) => t.estado === 'ACTIVO').length;
  return (
    <>
      <div className="titulo-pagina">
        <h1>
          {saludo()}, {nombre(usuario!.username)}
          <span className="fecha-hoy">{hoyLargo()}</span>
        </h1>
        <Link className="btn-primario" to="/tiendas">
          <Plus size={18} aria-hidden="true" /> Registrar tienda
        </Link>
      </div>
      <div className="resumen">
        <div className="resumen-principal">
          <span>Tiendas activas</span>
          <strong>{activas}</strong>
        </div>
        <div>
          <span>Dadas de baja</span>
          <strong>{datos.length - activas}</strong>
        </div>
        <div>
          <span>Giros distintos</span>
          <strong>{new Set(datos.map((t) => t.giro)).size}</strong>
        </div>
      </div>
    </>
  );
}

function InicioTienda() {
  const { usuario, moneda } = useSesion();
  const { datos, error } = useCarga(() => Promise.all([api<ResumenListado[]>('/listados'), api<Cliente[]>('/clientes')]));
  if (error) return <Mensaje tipo="error">{error}</Mensaje>;
  if (!datos) return <Cargando />;
  const [listados, clientes] = datos;
  const pendientes = listados.filter((l) => l.estado === 'PENDIENTE');
  const vencidos = pendientes.filter((l) => estadoListado(l) === 'VENCIDO');
  const porCobrar = pendientes.reduce((s, l) => s + Number(l.aPagar?.total ?? l.total), 0);

  return (
    <>
      <div className="titulo-pagina">
        <h1>
          {saludo()}, {nombre(usuario!.username)}
          <span className="fecha-hoy">{hoyLargo()}</span>
        </h1>
        <Link className="btn-primario" to="/compras/nueva">
          <Plus size={18} aria-hidden="true" /> Apuntar compra
        </Link>
      </div>

      <div className="resumen">
        <div className="resumen-principal">
          <span>Por cobrar a hoy, con mora</span>
          <strong>{dinero(porCobrar, moneda)}</strong>
        </div>
        <div className={vencidos.length ? 'resumen-alerta' : ''}>
          <span>Vencidos</span>
          <strong>{vencidos.length}</strong>
        </div>
        <div>
          <span>Listados por cobrar</span>
          <strong>{pendientes.length}</strong>
        </div>
        <div>
          <span>Clientes activos</span>
          <strong>{clientes.filter((c) => c.estado === 'ACTIVO').length}</strong>
        </div>
      </div>

      <h2>Por cobrar</h2>
      {pendientes.length ? (
        <BoletasPorCobrar listados={pendientes} base="/listados" moneda={moneda} accion="Cobrar" />
      ) : (
        <div className="vacio">
          <strong>Nada por cobrar por ahora.</strong>
          <p>Los listados de pago aparecen solos después de cada fecha de corte de sus clientes.</p>
          <Link className="btn-secundario" to="/compras/nueva">
            Apuntar una compra
          </Link>
        </div>
      )}
    </>
  );
}

export function Inicio() {
  const { usuario } = useSesion();
  if (usuario?.rol === 'ADMIN_SISTEMA') return <InicioSistema />;
  if (usuario?.rol === 'CLIENTE') return <MiCuenta />;
  return <InicioTienda />;
}
