import { api } from '../api';
import { Cargando, Mensaje } from '../componentes/Campo';
import type { EventoBitacora } from '../tipos';
import { useCarga } from '../useCarga';

const operaciones: Record<string, string> = {
  INICIAR_SESION: 'Inicio de sesión',
  CREAR: 'Alta',
  ACTUALIZAR: 'Modificación',
  DAR_DE_BAJA: 'Baja',
  DAR_DE_ALTA: 'Reactivación',
  REGISTRAR_COMPRA: 'Compra registrada',
  GENERAR_LISTADO: 'Listado generado',
  REGISTRAR_PAGO: 'Pago registrado',
};

// La base de datos guarda la hora en UTC; se muestra en hora de Lima.
const horaLima = (utc: string) =>
  new Date(`${utc.slice(0, 19).replace(' ', 'T')}Z`).toLocaleString('es-PE', { timeZone: 'America/Lima', dateStyle: 'short', timeStyle: 'medium' });

export function Bitacora() {
  const { datos, error, cargando } = useCarga(() => api<EventoBitacora[]>('/bitacora'));
  return (
    <>
      <div className="titulo-pagina">
        <h1>Bitácora de operaciones</h1>
      </div>
      <p className="nota">Registro de todas las operaciones realizadas en el sistema (las 200 más recientes).</p>
      <Mensaje tipo="error">{error}</Mensaje>
      {cargando && !datos ? (
        <Cargando />
      ) : (
        <div className="tabla-contenedor">
          <table>
            <thead>
              <tr>
                <th>Fecha y hora</th>
                <th>Usuario</th>
                <th>Operación</th>
                <th>Registro</th>
                <th>Detalle</th>
              </tr>
            </thead>
            <tbody>
              {datos?.map((b) => (
                <tr key={b.id}>
                  <td>{horaLima(b.fechaHora)}</td>
                  <td>{b.usuario ?? 'Sistema'}</td>
                  <td>{operaciones[b.operacion] ?? b.operacion}</td>
                  <td>
                    {b.entidad}
                    {b.entidadId ? ` #${b.entidadId}` : ''}
                  </td>
                  <td className="detalle-json">{Object.keys(b.detalle).length ? JSON.stringify(b.detalle) : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
