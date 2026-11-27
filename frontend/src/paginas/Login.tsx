import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Campo, Mensaje } from '../componentes/Campo';
import { useSesion } from '../sesion';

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
    <div className="login-fondo">
      <form className="login-tarjeta" onSubmit={enviar}>
        <div className="login-marca">
          <strong>▣ APUNTA</strong>
          <span>El cuaderno de fiados de tu negocio, con intereses calculados al día</span>
        </div>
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
    </div>
  );
}
