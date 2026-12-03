import type { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Cargando } from './componentes/Campo';
import { Layout } from './componentes/Layout';
import { AyudaPagina } from './paginas/AyudaPagina';
import { Bitacora } from './paginas/Bitacora';
import { ClienteDetalle } from './paginas/ClienteDetalle';
import { Clientes } from './paginas/Clientes';
import { CompraDetalle } from './paginas/CompraDetalle';
import { Inicio } from './paginas/Inicio';
import { ListadoDetalle } from './paginas/ListadoDetalle';
import { Listados } from './paginas/Listados';
import { Login } from './paginas/Login';
import { NuevaCompra } from './paginas/NuevaCompra';
import { Pagos } from './paginas/Pagos';
import { Productos } from './paginas/Productos';
import { Recuperar } from './paginas/Recuperar';
import { Tiendas } from './paginas/Tiendas';
import { useSesion } from './sesion';
import type { Rol } from './tipos';
import './App.css';

/** Muestra la pantalla solo a los roles indicados; sin sesión, envía al login. */
function Solo({ roles, children }: { roles: Rol[]; children: ReactNode }) {
  const { usuario } = useSesion();
  if (!usuario) return <Navigate to="/login" replace />;
  return roles.includes(usuario.rol) ? children : <Navigate to="/" replace />;
}

const TIENDA: Rol[] = ['ADMIN_TIENDA'];

export default function App() {
  const { usuario, cargando } = useSesion();
  if (cargando) return <Cargando />;

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/recuperar" element={<Recuperar />} />
      <Route element={usuario ? <Layout /> : <Navigate to="/login" replace />}>
        <Route path="/" element={<Inicio />} />
        <Route path="/ayuda" element={<AyudaPagina />} />
        <Route path="/tiendas" element={<Solo roles={['ADMIN_SISTEMA']}><Tiendas /></Solo>} />
        <Route path="/bitacora" element={<Solo roles={['ADMIN_SISTEMA', 'ADMIN_TIENDA']}><Bitacora /></Solo>} />
        <Route path="/productos" element={<Solo roles={TIENDA}><Productos /></Solo>} />
        <Route path="/clientes" element={<Solo roles={TIENDA}><Clientes /></Solo>} />
        <Route path="/clientes/:id" element={<Solo roles={TIENDA}><ClienteDetalle /></Solo>} />
        <Route path="/compras/nueva" element={<Solo roles={TIENDA}><NuevaCompra /></Solo>} />
        <Route path="/compras/:id" element={<Solo roles={TIENDA}><CompraDetalle /></Solo>} />
        <Route path="/listados" element={<Solo roles={TIENDA}><Listados /></Solo>} />
        <Route path="/listados/:id" element={<Solo roles={TIENDA}><ListadoDetalle /></Solo>} />
        <Route path="/pagos" element={<Solo roles={TIENDA}><Pagos /></Solo>} />
        <Route path="/mi-cuenta/compras/:id" element={<Solo roles={['CLIENTE']}><CompraDetalle origen="/mi-cuenta" /></Solo>} />
        <Route path="/mi-cuenta/listados/:id" element={<Solo roles={['CLIENTE']}><ListadoDetalle origen="/mi-cuenta" /></Solo>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
