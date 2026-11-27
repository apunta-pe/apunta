import type { ReactNode } from 'react';

/** Ícono "?" con la indicación de uso del campo (ayuda en línea que exige el enunciado). */
export function Ayuda({ texto }: { texto: string }) {
  return (
    <span className="ayuda" tabIndex={0} role="note" aria-label={texto} data-ayuda={texto}>
      ?
    </span>
  );
}

interface Props {
  etiqueta: string;
  ayuda: string;
  children: ReactNode;
  ancho?: 'normal' | 'doble' | 'completo';
}

/** Campo de formulario: etiqueta, ícono de ayuda y el control (input o select). */
export function Campo({ etiqueta, ayuda, children, ancho = 'normal' }: Props) {
  return (
    <label className={`campo campo-${ancho}`}>
      <span className="campo-titulo">
        {etiqueta}
        <Ayuda texto={ayuda} />
      </span>
      {children}
    </label>
  );
}

export function Mensaje({ tipo, children }: { tipo: 'error' | 'ok' | 'info'; children: ReactNode }) {
  if (!children) return null;
  return (
    <p className={`mensaje mensaje-${tipo}`} role={tipo === 'error' ? 'alert' : 'status'}>
      {children}
    </p>
  );
}

export function Cargando() {
  return <p className="cargando">Cargando…</p>;
}

export function Insignia({ estado }: { estado: string }) {
  const clase = ['ACTIVO', 'PAGADO', 'PAGADA'].includes(estado) ? 'ok' : estado === 'PENDIENTE' ? 'pendiente' : 'inactivo';
  const texto: Record<string, string> = { ACTIVO: 'Activo', INACTIVO: 'Inactivo', PENDIENTE: 'Pendiente', PAGADO: 'Pagado', PAGADA: 'Pagada' };
  return <span className={`insignia insignia-${clase}`}>{texto[estado] ?? estado}</span>;
}

export function Dato({ etiqueta, valor, destacado }: { etiqueta: string; valor: ReactNode; destacado?: boolean }) {
  return (
    <div className={`dato ${destacado ? 'dato-destacado' : ''}`}>
      <span>{etiqueta}</span>
      <strong>{valor}</strong>
    </div>
  );
}
