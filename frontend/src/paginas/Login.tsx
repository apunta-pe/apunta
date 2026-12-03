import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Boleta } from '../componentes/Boleta';
import { Campo, Mensaje } from '../componentes/Campo';
import { useSesion } from '../sesion';

/** Página de presentación pública (repositorio apunta-pe/apunta-landing, publicada con GitHub Pages). */
const PAGINA_PRESENTACION = 'https://apunta-pe.github.io/apunta-landing/';

export function Login() {
  const { usuario, iniciarSesion } = useSesion();
  const navegar = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (usuario) return <Navigate to="/" replace />;

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      await iniciarSesion(username.trim(), password);
      navegar('/', { replace: true });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setEnviando(false);
    }
  }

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
        </form>
      </section>
    </div>
  );
}
