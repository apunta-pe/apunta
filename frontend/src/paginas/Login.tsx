import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { Boleta } from '../componentes/Boleta';
import { Campo, Mensaje } from '../componentes/Campo';
import { useSesion, type CodigoPendiente } from '../sesion';

/** Página de presentación pública (repositorio apunta-pe/apunta-landing, publicada con GitHub Pages). */
const PAGINA_PRESENTACION = 'https://apunta-pe.github.io/apunta-landing/';

export function Login() {
  const { usuario, iniciarSesion, verificarCodigo } = useSesion();
  const navegar = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [pendiente, setPendiente] = useState<CodigoPendiente | null>(null);
  const [codigo, setCodigo] = useState('');
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (usuario) return <Navigate to="/" replace />;

  async function intentar(accion: () => Promise<void>) {
    setError('');
    setAviso('');
    setEnviando(true);
    try {
      await accion();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setEnviando(false);
    }
  }

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    void intentar(async () => {
      const r = await iniciarSesion(username.trim(), password);
      if (r.requiereCodigo) {
        setPendiente(r);
        setCodigo('');
      } else navegar('/', { replace: true });
    });
  };

  const verificar = (e: FormEvent) => {
    e.preventDefault();
    if (!pendiente) return;
    void intentar(async () => {
      await verificarCodigo(pendiente.desafio, codigo);
      navegar('/', { replace: true });
    });
  };

  const reenviar = () =>
    intentar(async () => {
      if (!pendiente) return;
      const r = await api<{ correo: string }>('/auth/reenviar', 'POST', { desafio: pendiente.desafio });
      setAviso(`Le enviamos un código nuevo a ${r.correo}.`);
    });

  const volver = () => {
    setPendiente(null);
    setCodigo('');
    setPassword('');
    setError('');
    setAviso('');
  };

  return (
    <div className="login">
      <section className="login-lado">
        <div className="login-cabecera">
          <div className="marca">
            <strong>Apunta</strong>
          </div>
          <a className="login-conocer" href={PAGINA_PRESENTACION}>
            ← Conozca Apunta
          </a>
        </div>
        <p className="login-lema">El cuaderno de fiados de tu negocio, con intereses calculados al día.</p>
        <div className="login-ejemplo" aria-hidden="true">
          <Boleta
            numero="N.º 001-000002"
            referencia="PAGO 26/09"
            titulo="Juan Pérez Soto"
            subtitulo="Dos compras a fin de mes"
            lineas={[
              { concepto: 'Capital', monto: 230 },
              { concepto: 'Interés (21 y 11 días)', monto: 3.47 },
              { concepto: 'Mora (7 días)', monto: 1.79, mora: true },
            ]}
            total={235.26}
            moneda="PEN"
            sello="PAGADO"
          />
          <p className="login-ejemplo-nota">Ejemplo con los datos de prueba del informe.</p>
        </div>
      </section>

      <section className="login-form">
        {pendiente ? (
          <form className="login-tarjeta" onSubmit={verificar}>
            <h1>Revise su correo</h1>
            <p>
              Le enviamos un código de 6 dígitos a <strong>{pendiente.correo}</strong>. Vence en 10 minutos.
            </p>
            <Campo etiqueta="Código de verificación" ayuda="Los 6 números del correo de Apunta. Si no lo ve, revise la carpeta de spam o pida otro." ancho="completo">
              <input
                className="login-codigo"
                value={codigo}
                onChange={(e) => setCodigo(e.target.value.replace(/\D/g, '').slice(0, 6))}
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="\d{6}"
                required
                autoFocus
              />
            </Campo>
            <Mensaje tipo="error">{error}</Mensaje>
            <Mensaje tipo="ok">{aviso}</Mensaje>
            <button type="submit" className="btn-primario btn-ancho" disabled={enviando || codigo.length !== 6}>
              {enviando ? 'Verificando…' : 'Verificar e ingresar'}
            </button>
            <div className="login-enlaces">
              <button type="button" className="btn-enlace" onClick={() => void reenviar()} disabled={enviando}>
                Enviar otro código
              </button>
              <button type="button" className="btn-enlace" onClick={volver}>
                Volver
              </button>
            </div>
          </form>
        ) : (
          <form className="login-tarjeta" onSubmit={enviar}>
            <h1>Ingresar</h1>
            <p>Use el usuario y la clave que le dio su tienda o el administrador.</p>
            <Campo etiqueta="Usuario" ayuda="El usuario que le asignó el administrador del sistema o su tienda." ancho="completo">
              <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required autoFocus />
            </Campo>
            <Campo etiqueta="Clave" ayuda="Su clave personal, de al menos 8 caracteres. Distingue mayúsculas y minúsculas." ancho="completo">
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
            </Campo>
            <Mensaje tipo="error">{error}</Mensaje>
            <button type="submit" className="btn-primario btn-ancho" disabled={enviando}>
              {enviando ? 'Ingresando…' : 'Ingresar'}
            </button>
            <div className="login-enlaces">
              <Link to="/recuperar">¿Olvidó su clave?</Link>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
