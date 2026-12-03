/** Cliente HTTP de la API de Apunta. Agrega el token de sesión y traduce los errores. */

const BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? 'http://localhost:3000';
const CLAVE_TOKEN = 'apunta.token';

export class ErrorApi extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

let alExpirarSesion: (() => void) | null = null;

export const sesion = {
  token: (): string | null => localStorage.getItem(CLAVE_TOKEN),
  guardar: (token: string) => localStorage.setItem(CLAVE_TOKEN, token),
  borrar: () => localStorage.removeItem(CLAVE_TOKEN),
  /** Se llama cuando la API responde 401 a una petición con sesión (token vencido). */
  alExpirar: (fn: () => void) => {
    alExpirarSesion = fn;
  },
};

type Metodo = 'GET' | 'POST' | 'PUT' | 'PATCH';

export async function api<T>(ruta: string, metodo: Metodo = 'GET', cuerpo?: unknown): Promise<T> {
  const token = sesion.token();
  let res: Response;
  try {
    res = await fetch(`${BASE}/api${ruta}`, {
      method: metodo,
      headers: {
        ...(cuerpo !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined,
    });
  } catch {
    throw new ErrorApi(0, 'No se pudo conectar con el servidor. Verifique su conexión e intente de nuevo.');
  }
  const datos = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token && !ruta.startsWith('/auth/')) alExpirarSesion?.();
    throw new ErrorApi(res.status, datos.error ?? `Error ${res.status}`);
  }
  return datos as T;
}
