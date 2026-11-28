import type { ReactNode } from 'react';
import { CircleHelp } from 'lucide-react';

/** Ícono de ayuda con la indicación de uso del campo (ayuda en línea que exige el enunciado). */
export function Ayuda({ texto }: { texto: string }) {
  return (
    <span className="ayuda" tabIndex={0} role="note" aria-label={texto} data-ayuda={texto}>
      <CircleHelp size={18} strokeWidth={2} aria-hidden="true" />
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

/** Esqueleto de carga: líneas que ocupan el lugar del contenido. */
export function Cargando() {
  return (
    <div className="cargando" aria-busy="true" aria-label="Cargando">
      <span />
      <span />
      <span />
    </div>
  );
}

const textos: Record<string, string> = {
  ACTIVO: 'Activo',
  INACTIVO: 'Inactivo',
  PENDIENTE: 'Pendiente',
  PAGADO: 'Pagado',
  PAGADA: 'Pagada',
  VENCIDO: 'Vencido',
};

/** Estado como sello pequeño: pagado en carbón, vencido en rojo. */
export function Insignia({ estado }: { estado: string }) {
  const clase = ['ACTIVO', 'PAGADO', 'PAGADA'].includes(estado)
    ? 'ok'
    : estado === 'VENCIDO'
      ? 'vencido'
      : estado === 'PENDIENTE'
        ? 'pendiente'
        : 'inactivo';
  return <span className={`insignia insignia-${clase}`}>{textos[estado] ?? estado}</span>;
}

export function Dato({ etiqueta, valor, destacado }: { etiqueta: string; valor: ReactNode; destacado?: boolean }) {
  return (
    <div className={`dato ${destacado ? 'dato-destacado' : ''}`}>
      <span>{etiqueta}</span>
      <strong>{valor}</strong>
    </div>
  );
}
