import { useEffect, useRef, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import { BookOpenCheck, Ellipsis, Home, LifeBuoy, LogOut, NotebookPen, Package, ReceiptText, ScrollText, Store, Users, Wallet } from 'lucide-react';
import { matchPath, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useSesion } from '../sesion';
import type { Rol } from '../tipos';

interface ItemMenu {
  ruta: string;
  texto: string;
  /** Texto para la barra inferior del celular. */
  corto?: string;
  icono: LucideIcon;
}

/** En el celular, los primeros cuatro van en la barra inferior y el resto en "Más". */
const EN_BARRA = 4;

const menus: Record<Rol, ItemMenu[]> = {
  ADMIN_SISTEMA: [
    { ruta: '/', texto: 'Inicio', icono: Home },
    { ruta: '/tiendas', texto: 'Tiendas', icono: Store },
    { ruta: '/bitacora', texto: 'Bitácora', icono: ScrollText },
    { ruta: '/ayuda', texto: 'Ayuda', icono: LifeBuoy },
  ],
  ADMIN_TIENDA: [
    { ruta: '/', texto: 'Inicio', icono: Home },
    { ruta: '/compras/nueva', texto: 'Apuntar compra', corto: 'Apuntar', icono: NotebookPen },
    { ruta: '/listados', texto: 'Por cobrar', icono: ReceiptText },
    { ruta: '/clientes', texto: 'Clientes', icono: Users },
    { ruta: '/productos', texto: 'Productos', icono: Package },
    { ruta: '/pagos', texto: 'Pagos', icono: Wallet },
    { ruta: '/bitacora', texto: 'Bitácora', icono: ScrollText },
    { ruta: '/ayuda', texto: 'Ayuda', icono: LifeBuoy },
  ],
  CLIENTE: [
    { ruta: '/', texto: 'Mi cuenta', icono: BookOpenCheck },
    { ruta: '/ayuda', texto: 'Ayuda', icono: LifeBuoy },
  ],
};

const nombreRol: Record<Rol, string> = {
  ADMIN_SISTEMA: 'Administrador del sistema',
  ADMIN_TIENDA: 'Administrador de tienda',
  CLIENTE: 'Cliente',
};

export function Layout() {
  const { usuario, tienda, cerrarSesion } = useSesion();
  const navegar = useNavigate();
  const { pathname } = useLocation();
  const [masAbierto, setMasAbierto] = useState(false);
  const refNav = useRef<HTMLElement>(null);

  // El panel "Más" se cierra con Escape o al tocar fuera del menú.
  useEffect(() => {
    if (!masAbierto) return;
    const alTocar = (e: PointerEvent) => {
      if (!refNav.current?.contains(e.target as Node)) setMasAbierto(false);
    };
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMasAbierto(false);
    };
    document.addEventListener('pointerdown', alTocar);
    document.addEventListener('keydown', alTeclear);
    return () => {
      document.removeEventListener('pointerdown', alTocar);
      document.removeEventListener('keydown', alTeclear);
    };
  }, [masAbierto]);

  if (!usuario) return null;
  const items = menus[usuario.rol];
  const conMas = items.length > EN_BARRA + 1;
  // En el celular, "Más" se marca como activo cuando la página actual está dentro de él.
  const extraActiva = conMas && items.slice(EN_BARRA).some((i) => matchPath({ path: i.ruta, end: i.ruta === '/' }, pathname));
  const salir = () => {
    cerrarSesion();
    navegar('/login');
  };

  return (
    <div className="apunta-app">
      <aside className="sidebar">
        <div className="marca">
          <strong>Apunta</strong>
          <small>{tienda?.razonSocial ?? 'Cuenta corriente de fiados'}</small>
        </div>
        <nav ref={refNav} aria-label="Menú principal" className={masAbierto ? 'mas-abierto' : ''}>
          {items.map(({ ruta, texto, corto, icono: Icono }, i) => (
            <NavLink
              key={ruta}
              to={ruta}
              end={ruta === '/'}
              onClick={() => setMasAbierto(false)}
              className={({ isActive }) => `menu-item ${isActive ? 'activo' : ''} ${conMas && i >= EN_BARRA ? 'menu-extra' : ''}`}
            >
              <Icono size={20} strokeWidth={2} aria-hidden="true" />
              <span className="texto-largo">{texto}</span>
              <span className="texto-corto">{corto ?? texto}</span>
            </NavLink>
          ))}
          {conMas && (
            <button type="button" className={`menu-item menu-mas ${extraActiva ? 'activo' : ''}`} aria-expanded={masAbierto} onClick={() => setMasAbierto((v) => !v)}>
              <Ellipsis size={20} strokeWidth={2} aria-hidden="true" />
              <span className="texto-corto">Más</span>
            </button>
          )}
        </nav>
        <div className="sesion">
          <span className="avatar" aria-hidden="true">
            {usuario.username.charAt(0).toUpperCase()}
          </span>
          <span className="sesion-datos">
            <strong>{usuario.username}</strong>
            <small>{nombreRol[usuario.rol]}</small>
          </span>
          <button className="btn-salir" title="Cerrar sesión" aria-label="Cerrar sesión" onClick={salir}>
            <LogOut size={18} aria-hidden="true" />
          </button>
        </div>
      </aside>

      <div className="contenido">
        <main className="principal">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
