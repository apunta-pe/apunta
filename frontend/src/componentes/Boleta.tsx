import type { ReactNode } from 'react';
import { dinero } from '../formato';
import type { Moneda } from '../tipos';

export type Sello = 'VENCIDO' | 'PAGADO' | 'PENDIENTE';

interface Props {
  numero: string;
  referencia?: string;
  titulo: ReactNode;
  subtitulo?: ReactNode;
  lineas: { concepto: ReactNode; monto: string | number; mora?: boolean }[];
  totalEtiqueta?: string;
  total: string | number;
  moneda: Moneda;
  sello?: Sello;
  emitida?: boolean;
  children?: ReactNode;
}

/**
 * La boleta: cada cálculo del fiado se presenta como una hoja del talonario, con su número de
 * serie, el desglose y el total en grande. El estado se estampa como sello.
 */
export function Boleta({ numero, referencia, titulo, subtitulo, lineas, totalEtiqueta = 'Total', total, moneda, sello, emitida, children }: Props) {
  return (
    <article className={`boleta ${emitida ? 'boleta-emitida' : ''}`}>
      <div className="boleta-serie">
        <span>{numero}</span>
        {referencia && <span>{referencia}</span>}
      </div>
      <div className="boleta-titulo">{titulo}</div>
      {subtitulo && <div className="boleta-sub">{subtitulo}</div>}
      <hr className="boleta-sep" />
      <div className="boleta-lineas">
        {lineas.map((l, i) => (
          <div className={`boleta-linea ${l.mora ? 'mora' : ''}`} key={i}>
            <span>{l.concepto}</span>
            <span>{dinero(l.monto, moneda)}</span>
          </div>
        ))}
        {sello && (
          <span className={`sello sello-${sello.toLowerCase()}`} aria-label={`Estado: ${sello.toLowerCase()}`}>
            {sello}
          </span>
        )}
      </div>
      <hr className="boleta-sep" />
      <div className="boleta-total">
        <span>{totalEtiqueta}</span>
        <strong>{dinero(total, moneda)}</strong>
      </div>
      {children && <div className="boleta-acciones">{children}</div>}
    </article>
  );
}
