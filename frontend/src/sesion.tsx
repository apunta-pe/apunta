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
  /** Con clave correcta: entra, o devuelve el desafío si hay que verificar un código del correo. */
  iniciarSesion(username: string, password: string): Promise<ResultadoIngreso>;
  verificarCodigo(desafio: string, codigo: string): Promise<Usuario>;
  cerrarSesion(): void;
}

interface RespuestaSesion {
  token: string;
  usuario: Usuario;
  tienda: TiendaSesion | null;
}

/** Se pide un código enviado al correo (mostrado en parte, p. ej. jo***@gmail.com). */
export interface CodigoPendiente {
  requiereCodigo: true;
  desafio: string;
  correo: string;
}

export type ResultadoIngreso = { requiereCodigo: false; usuario: Usuario } | CodigoPendiente;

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

  const abrir = useCallback((r: RespuestaSesion) => {
    sesion.guardar(r.token);
    setUsuario(r.usuario);
    setTienda(r.tienda);
    return r.usuario;
  }, []);

  const iniciarSesion = useCallback(
    async (username: string, password: string): Promise<ResultadoIngreso> => {
      const r = await api<RespuestaSesion | CodigoPendiente>('/auth/login', 'POST', { username, password });
      if ('requiereCodigo' in r) return r;
      return { requiereCodigo: false, usuario: abrir(r) };
    },
    [abrir],
  );

  const verificarCodigo = useCallback(
    async (desafio: string, codigo: string) => abrir(await api<RespuestaSesion>('/auth/verificar', 'POST', { desafio, codigo })),
    [abrir],
  );

  const valor = useMemo(
    () => ({ usuario, tienda, moneda: tienda?.moneda ?? ('PEN' as Moneda), cargando, iniciarSesion, verificarCodigo, cerrarSesion }),
    [usuario, tienda, cargando, iniciarSesion, verificarCodigo, cerrarSesion],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSesion(): ContextoSesion {
  const c = useContext(Contexto);
  if (!c) throw new Error('useSesion debe usarse dentro de ProveedorSesion');
  return c;
}
