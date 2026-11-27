import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useSesion } from '../sesion';
import type { Rol } from '../tipos';

const menus: Record<Rol, { ruta: string; texto: string }[]> = {
  ADMIN_SISTEMA: [
    { ruta: '/', texto: 'Inicio' },
    { ruta: '/tiendas', texto: 'Tiendas' },
    { ruta: '/bitacora', texto: 'Bitácora' },
    { ruta: '/ayuda', texto: 'Ayuda' },
  ],
  ADMIN_TIENDA: [
    { ruta: '/', texto: 'Inicio' },
    { ruta: '/compras/nueva', texto: 'Nueva compra' },
    { ruta: '/clientes', texto: 'Clientes' },
    { ruta: '/productos', texto: 'Productos' },
    { ruta: '/listados', texto: 'Listados de pago' },
    { ruta: '/pagos', texto: 'Pagos' },
    { ruta: '/bitacora', texto: 'Bitácora' },
    { ruta: '/ayuda', texto: 'Ayuda' },
  ],
  CLIENTE: [
    { ruta: '/', texto: 'Mi cuenta' },
    { ruta: '/ayuda', texto: 'Ayuda' },
  ],
};

const nombreRol: Record<Rol, string> = {
  ADMIN_SISTEMA: 'Administrador del sistema',
  ADMIN_TIENDA: 'Administrador de tienda',
  CLIENTE: 'Cliente',
};

export function Layout() {
  const { usuario, cerrarSesion } = useSesion();
  const navegar = useNavigate();
  if (!usuario) return null;

  return (
    <div className="apunta-app">
      <aside className="sidebar">
        <div className="marca">
          <strong>▣ APUNTA</strong>
          <small>Control de cuenta corriente</small>
        </div>
        <nav aria-label="Menú principal">
          {menus[usuario.rol].map((m) => (
            <NavLink key={m.ruta} to={m.ruta} end={m.ruta === '/'} className={({ isActive }) => `menu-item ${isActive ? 'activo' : ''}`}>
              {m.texto}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="contenido">
        <header className="topbar">
          <div className="usuario">
            <span className="avatar">{usuario.username.charAt(0).toUpperCase()}</span>
            <span>
              <strong>{usuario.username}</strong>
              <small>{nombreRol[usuario.rol]}</small>
            </span>
            <button
              className="btn-secundario btn-chico"
              onClick={() => {
                cerrarSesion();
                navegar('/login');
              }}
            >
              Cerrar sesión
            </button>
          </div>
        </header>
        <main className="principal">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
