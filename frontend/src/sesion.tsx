import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, sesion } from './api';
import type { Moneda, Usuario } from './tipos';

export interface TiendaSesion {
  razonSocial: string;
  moneda: Moneda;
}

interface ContextoSesion {
  usuario: Usuario | null;
  tienda: TiendaSesion | null;
  /** Moneda de la tienda del usuario (PEN si no tiene tienda). */
  moneda: Moneda;
  cargando: boolean;
  iniciarSesion(username: string, password: string): Promise<Usuario>;
  cerrarSesion(): void;
}

const Contexto = createContext<ContextoSesion | null>(null);

export function ProveedorSesion({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [tienda, setTienda] = useState<TiendaSesion | null>(null);
  const [cargando, setCargando] = useState(!!sesion.token());

  const cerrarSesion = useCallback(() => {
    sesion.borrar();
    setUsuario(null);
    setTienda(null);
  }, []);

  useEffect(() => {
    sesion.alExpirar(cerrarSesion);
    if (!sesion.token()) return;
    api<{ usuario: Usuario; tienda: TiendaSesion | null }>('/auth/me')
      .then((r) => {
        setUsuario(r.usuario);
        setTienda(r.tienda);
      })
      .catch(() => sesion.borrar())
      .finally(() => setCargando(false));
  }, [cerrarSesion]);

  const iniciarSesion = useCallback(async (username: string, password: string) => {
    const r = await api<{ token: string; usuario: Usuario; tienda: TiendaSesion | null }>('/auth/login', 'POST', { username, password });
    sesion.guardar(r.token);
    setUsuario(r.usuario);
    setTienda(r.tienda);
    return r.usuario;
  }, []);

  const valor = useMemo(
    () => ({ usuario, tienda, moneda: tienda?.moneda ?? ('PEN' as Moneda), cargando, iniciarSesion, cerrarSesion }),
    [usuario, tienda, cargando, iniciarSesion, cerrarSesion],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSesion(): ContextoSesion {
  const c = useContext(Contexto);
  if (!c) throw new Error('useSesion debe usarse dentro de ProveedorSesion');
  return c;
}
