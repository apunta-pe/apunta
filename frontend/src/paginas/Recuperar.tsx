import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { api } from '../api';
import { Campo, Mensaje } from '../componentes/Campo';
import { useSesion } from '../sesion';

/** Cambio de clave con un código enviado al correo del usuario. */
export function Recuperar() {
  const { usuario } = useSesion();
  const [username, setUsername] = useState('');
  const [desafio, setDesafio] = useState('');
  const [aviso, setAviso] = useState('');
  const [codigo, setCodigo] = useState('');
  const [clave, setClave] = useState('');
  const [repetida, setRepetida] = useState('');
  const [error, setError] = useState('');
  const [listo, setListo] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (usuario) return <Navigate to="/" replace />;

  async function intentar(accion: () => Promise<void>) {
    setError('');
    setEnviando(true);
    try {
      await accion();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setEnviando(false);
    }
  }

  const pedir = (e?: FormEvent) => {
    e?.preventDefault();
    void intentar(async () => {
      const r = await api<{ desafio: string; mensaje: string }>('/auth/recuperar', 'POST', { username: username.trim() });
      setDesafio(r.desafio);
      setAviso(r.mensaje);
      setCodigo('');
    });
  };

  const cambiar = (e: FormEvent) => {
    e.preventDefault();
    if (clave !== repetida) {
      setError('Las dos claves no coinciden.');
      return;
    }
    void intentar(async () => {
      const r = await api<{ mensaje: string }>('/auth/restablecer', 'POST', { desafio, codigo, nuevaClave: clave });
      setListo(r.mensaje);
    });
  };

  return (
    <div className="login login-solo">
      <section className="login-form">
        {listo ? (
          <div className="login-tarjeta">
            <h1>Clave cambiada</h1>
            <Mensaje tipo="ok">{listo}</Mensaje>
            <Link to="/login" className="btn-primario btn-ancho">
              Ir a ingresar
            </Link>
          </div>
        ) : !desafio ? (
          <form className="login-tarjeta" onSubmit={pedir}>
            <h1>Cambiar mi clave</h1>
            <p>Escriba su usuario. Le enviaremos un código de 6 dígitos al correo registrado.</p>
            <Campo etiqueta="Usuario" ayuda="El usuario con el que ingresa a Apunta." ancho="completo">
              <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required autoFocus />
            </Campo>
            <Mensaje tipo="error">{error}</Mensaje>
            <button type="submit" className="btn-primario btn-ancho" disabled={enviando}>
              {enviando ? 'Enviando…' : 'Enviarme el código'}
            </button>
            <div className="login-enlaces">
              <Link to="/login">Volver a ingresar</Link>
            </div>
          </form>
        ) : (
          <form className="login-tarjeta" onSubmit={cambiar}>
            <h1>Revise su correo</h1>
            <p>{aviso} Vence en 10 minutos.</p>
            <Campo etiqueta="Código de verificación" ayuda="Los 6 números del correo de Apunta. Si no lo ve, revise la carpeta de spam o pida otro." ancho="completo">
              <input
                className="login-codigo"
                value={codigo}
                onChange={(e) => setCodigo(e.target.value.replace(/\D/g, '').slice(0, 6))}
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                autoFocus
              />
            </Campo>
            <Campo etiqueta="Nueva clave" ayuda="Al menos 8 caracteres. Distingue mayúsculas y minúsculas." ancho="completo">
              <input type="password" value={clave} onChange={(e) => setClave(e.target.value)} autoComplete="new-password" minLength={8} required />
            </Campo>
            <Campo etiqueta="Repita la nueva clave" ayuda="Escríbala otra vez para evitar errores." ancho="completo">
              <input type="password" value={repetida} onChange={(e) => setRepetida(e.target.value)} autoComplete="new-password" minLength={8} required />
            </Campo>
            <Mensaje tipo="error">{error}</Mensaje>
            <button type="submit" className="btn-primario btn-ancho" disabled={enviando || codigo.length !== 6}>
              {enviando ? 'Cambiando…' : 'Cambiar clave'}
            </button>
            <div className="login-enlaces">
              <button type="button" className="btn-enlace" onClick={() => pedir()} disabled={enviando}>
                Enviar otro código
              </button>
              <Link to="/login">Volver a ingresar</Link>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
