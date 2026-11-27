import { useCallback, useEffect, useState } from 'react';

/** Carga datos de la API y expone estado de carga, error y una función para recargar. */
export function useCarga<T>(cargar: () => Promise<T>, dependencias: unknown[] = []) {
  const [datos, setDatos] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(true);
  const [version, setVersion] = useState(0);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const fn = useCallback(cargar, dependencias);

  useEffect(() => {
    let vigente = true;
    setCargando(true);
    fn()
      .then((d) => {
        if (vigente) {
          setDatos(d);
          setError('');
        }
      })
      .catch((e: Error) => vigente && setError(e.message))
      .finally(() => vigente && setCargando(false));
    return () => {
      vigente = false;
    };
  }, [fn, version]);

  return { datos, error, cargando, recargar: () => setVersion((v) => v + 1) };
}
