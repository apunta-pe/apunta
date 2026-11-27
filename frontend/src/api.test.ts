import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// localStorage mínimo para el entorno de Node.
const almacen = new Map<string, string>();
const localStorageFalso = {
  getItem: (k: string) => almacen.get(k) ?? null,
  setItem: (k: string, v: string) => almacen.set(k, v),
  removeItem: (k: string) => almacen.delete(k),
};

const { api, ErrorApi, sesion } = await import('./api');

const respuesta = (status: number, cuerpo: unknown) => Promise.resolve(new Response(JSON.stringify(cuerpo), { status }));

describe('cliente de la API', () => {
  beforeEach(() => {
    almacen.clear();
    vi.stubGlobal('localStorage', localStorageFalso);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('envía el token de la sesión', async () => {
    sesion.guardar('abc');
    const fetchMock = vi.fn(() => respuesta(200, { ok: true }));
    vi.stubGlobal('fetch', fetchMock);
    await api('/clientes');
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer abc');
  });

  it('convierte la respuesta de error en ErrorApi con el mensaje del servidor', async () => {
    vi.stubGlobal('fetch', vi.fn(() => respuesta(422, { error: 'El pago debe ser exactamente 235.26' })));
    await expect(api('/pagos', 'POST', {})).rejects.toEqual(new ErrorApi(422, 'El pago debe ser exactamente 235.26'));
  });

  it('avisa cuando la sesión venció', async () => {
    sesion.guardar('vencido');
    const alExpirar = vi.fn();
    sesion.alExpirar(alExpirar);
    vi.stubGlobal('fetch', vi.fn(() => respuesta(401, { error: 'Sesión no válida o vencida' })));
    await expect(api('/clientes')).rejects.toBeInstanceOf(ErrorApi);
    expect(alExpirar).toHaveBeenCalled();
  });

  it('da un mensaje claro si no hay conexión', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))));
    await expect(api('/clientes')).rejects.toThrow(/No se pudo conectar/);
  });
});
