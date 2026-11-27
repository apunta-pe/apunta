import { Link } from 'react-router-dom';
import { api } from '../api';
import { Cargando, Mensaje } from '../componentes/Campo';
import { TablaListados } from '../componentes/Credito';
import { dinero } from '../formato';
import { useSesion } from '../sesion';
import type { Cliente, ResumenListado, Tienda } from '../tipos';
import { useCarga } from '../useCarga';
import { MiCuenta } from './MiCuenta';

function InicioSistema() {
  const { datos, error } = useCarga(() => api<Tienda[]>('/tiendas'));
  if (error) return <Mensaje tipo="error">{error}</Mensaje>;
  if (!datos) return <Cargando />;
  const activas = datos.filter((t) => t.estado === 'ACTIVO').length;
  return (
    <>
      <div className="titulo-pagina">
        <h1>Panel del administrador</h1>
        <Link className="btn-primario" to="/tiendas">
          Gestionar tiendas
        </Link>
      </div>
      <div className="tarjetas">
        <div className="tarjeta">
          <span>Tiendas activas</span>
          <strong>{activas}</strong>
        </div>
        <div className="tarjeta">
          <span>Tiendas dadas de baja</span>
          <strong>{datos.length - activas}</strong>
        </div>
        <div className="tarjeta">
          <span>Giros distintos</span>
          <strong>{new Set(datos.map((t) => t.giro)).size}</strong>
        </div>
      </div>
    </>
  );
}

function InicioTienda() {
  const { tienda, moneda } = useSesion();
  const { datos, error } = useCarga(() => Promise.all([api<ResumenListado[]>('/listados'), api<Cliente[]>('/clientes')]));
  if (error) return <Mensaje tipo="error">{error}</Mensaje>;
  if (!datos) return <Cargando />;
  const [listados, clientes] = datos;
  const pendientes = listados.filter((l) => l.estado === 'PENDIENTE');
  const porCobrar = pendientes.reduce((s, l) => s + Number(l.total), 0);

  return (
    <>
      <div className="titulo-pagina">
        <h1>{tienda?.razonSocial ?? 'Mi tienda'}</h1>
        <Link className="btn-primario" to="/compras/nueva">
          + Nueva compra
        </Link>
      </div>
      <div className="tarjetas">
        <div className="tarjeta">
          <span>Clientes activos</span>
          <strong>{clientes.filter((c) => c.estado === 'ACTIVO').length}</strong>
        </div>
        <div className="tarjeta">
          <span>Listados por cobrar</span>
          <strong>{pendientes.length}</strong>
        </div>
        <div className="tarjeta tarjeta-destacada">
          <span>Total por cobrar (sin mora)</span>
          <strong>{dinero(porCobrar, moneda)}</strong>
        </div>
      </div>
      <h2>Listados pendientes de pago</h2>
      <TablaListados listados={pendientes} base="/listados" conCliente moneda={moneda} />
    </>
  );
}

export function Inicio() {
  const { usuario } = useSesion();
  if (usuario?.rol === 'ADMIN_SISTEMA') return <InicioSistema />;
  if (usuario?.rol === 'CLIENTE') return <MiCuenta />;
  return <InicioTienda />;
}
