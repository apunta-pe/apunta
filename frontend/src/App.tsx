
import { useState } from 'react'
import './App.css'

type Rol = 'ADMIN_SISTEMA' | 'ADMIN_TIENDA' | 'CLIENTE'
type Vista = 'Inicio' | 'Tiendas' | 'Productos' | 'Clientes' | 'Compras' | 'Plan de pagos' | 'Pagos' | 'Consultas'
type Estado = 'Activo' | 'Inactivo'

type Cliente = {
  id: number
  dni: string
  nombre: string
  tipoTasa: string
  tasa: string
  moneda: string
  limite: string
  meses: string
  corte: string
  pago: string
  estado: Estado
}

const inicial: Cliente = {
  id: 0, dni: '', nombre: '', tipoTasa: 'Efectiva',
  tasa: '', moneda: 'PEN', limite: '', meses: '3',
  corte: '20', pago: '26', estado: 'Activo'
}

const menus: Record<Rol, Vista[]> = {
  ADMIN_SISTEMA: ['Inicio', 'Tiendas'],
  ADMIN_TIENDA: ['Inicio', 'Productos', 'Clientes', 'Compras', 'Plan de pagos', 'Pagos'],
  CLIENTE: ['Inicio', 'Consultas']
}

function App() {
  const [rol] = useState<Rol>('ADMIN_TIENDA')
  const [vista, setVista] = useState<Vista>('Clientes')
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [form, setForm] = useState<Cliente>({ ...inicial })
  const [editando, setEditando] = useState<number | null>(null)
  const [mostrar, setMostrar] = useState(true)
  const [error, setError] = useState('')

  function cambiar(campo: keyof Cliente, valor: string) {
    setForm(actual => ({ ...actual, [campo]: valor }))
    setError('')
  }

  function cancelar() {
    setForm({ ...inicial })
    setEditando(null)
    setMostrar(false)
    setError('')
  }

  function guardar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()

    if (!/^\d{8}$/.test(form.dni)) {
      setError('El DNI debe contener exactamente 8 dígitos.')
      return
    }

    if (!form.nombre.trim()) {
      setError('Ingresa los nombres y apellidos.')
      return
    }

    if (clientes.some(c => c.dni === form.dni && c.id !== editando)) {
      setError('Ya existe un cliente con ese DNI.')
      return
    }

    if (Number(form.tasa) < 0 || form.tasa === '' ||
        Number(form.limite) <= 0 || Number(form.meses) < 1 ||
        Number(form.corte) < 1 || Number(form.corte) > 28 ||
        Number(form.pago) < 1 || Number(form.pago) > 28) {
      setError('Revisa la tasa, el límite, los meses y los días (1 al 28).')
      return
    }

    if (editando !== null) {
      setClientes(actual => actual.map(c =>
        c.id === editando ? { ...form, nombre: form.nombre.trim() } : c
      ))
    } else {
      setClientes(actual => [
        ...actual,
        { ...form, id: Date.now(), nombre: form.nombre.trim() }
      ])
    }

    cancelar()
  }

  function editar(cliente: Cliente) {
    setForm({ ...cliente })
    setEditando(cliente.id)
    setMostrar(true)
  }

  function eliminar(id: number) {
    if (window.confirm('¿Eliminar este cliente de la demostración?')) {
      setClientes(actual => actual.filter(c => c.id !== id))
      if (editando === id) cancelar()
    }
  }

  const campo = (
    titulo: string,
    clave: keyof Cliente,
    ayuda: string,
    tipo = 'text',
    opciones?: string[]
  ) => (
    <label className="campo" key={clave}>
      <span className="campo-titulo">
        {titulo}
        <span className="ayuda" title={ayuda} aria-label={ayuda}>?</span>
      </span>
      {opciones ? (
        <select
          value={String(form[clave])}
          onChange={e => cambiar(clave, e.target.value)}
        >
          {opciones.map(o => <option key={o}>{o}</option>)}
        </select>
      ) : (
        <input
          type={tipo}
          value={String(form[clave])}
          onChange={e => cambiar(clave, e.target.value)}
          placeholder={titulo}
          required
          min={tipo === 'number' ? '0' : undefined}
          step={tipo === 'number' ? 'any' : undefined}
        />
      )}
    </label>
  )

  return (
    <div className="apunta-app">
      <aside className="sidebar">
        <div className="marca">
          <strong>▣ APUNTA</strong>
          <small>Control de cuenta corriente</small>
        </div>

        <nav aria-label="Menú principal">
          {menus[rol].map(item => (
            <button
              key={item}
              className={`menu-item ${vista === item ? 'activo' : ''}`}
              onClick={() => setVista(item)}
            >
              <span>•</span> {item}
            </button>
          ))}
        </nav>
      </aside>

      <div className="contenido">
        <header className="topbar">
          <div className="usuario">
            <span className="avatar">A</span>
            <span>Admin</span>
          </div>
        </header>

        <main className="principal">
          {vista === 'Clientes' ? (
            <>
              <div className="titulo-pagina">
                <h1>Gestión de clientes</h1>
                <button className="btn-primario" onClick={() => {
                  setForm({ ...inicial })
                  setEditando(null)
                  setMostrar(true)
                  setError('')
                }}>
                  + Nuevo cliente
                </button>
              </div>

              {mostrar && (
                <form className="panel-formulario" onSubmit={guardar}>
                  <div className="form-grid">
                    {campo('DNI', 'dni', 'Documento de identidad de 8 dígitos.')}
                    {campo('Nombres y apellidos', 'nombre', 'Nombre completo del cliente.')}
                    {campo('Tipo de tasa', 'tipoTasa', 'Tipo de tasa aplicada al crédito.', 'text', ['Efectiva', 'Nominal'])}
                    {campo('Tasa compensatoria (%)', 'tasa', 'Porcentaje de interés compensatorio.', 'number')}
                    {campo('Moneda', 'moneda', 'Moneda de la cuenta.', 'text', ['PEN', 'USD'])}
                    {campo('Límite de crédito', 'limite', 'Importe máximo de crédito permitido.', 'number')}
                    {campo('Máximo de meses', 'meses', 'Plazo máximo para financiar compras.', 'number')}
                    {campo('Día de corte', 'corte', 'Día mensual de cierre de cuenta, del 1 al 28.', 'number')}
                    {campo('Día de pago', 'pago', 'Día mensual de vencimiento, del 1 al 28.', 'number')}
                    {campo('Estado', 'estado', 'Situación del cliente.', 'text', ['Activo', 'Inactivo'])}
                  </div>

                  {error && <p className="error" role="alert">{error}</p>}

                  <div className="acciones-form">
                    <button type="button" className="btn-secundario" onClick={cancelar}>
                      Cancelar
                    </button>
                    <button type="submit" className="btn-primario">
                      {editando !== null ? 'Actualizar cliente' : 'Guardar cliente'}
                    </button>
                  </div>
                </form>
              )}

              <div className="tabla-contenedor">
                <table>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>DNI</th>
                      <th>Nombres</th>
                      <th>Límite de crédito</th>
                      <th>Estado</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {clientes.length === 0 ? (
                      <tr><td colSpan={6} className="sin-datos">
                        No hay clientes registrados todavía.
                      </td></tr>
                    ) : clientes.map((c, i) => (
                      <tr key={c.id}>
                        <td>{i + 1}</td>
                        <td>{c.dni}</td>
                        <td>{c.nombre}</td>
                        <td>{c.moneda === 'PEN' ? 'S/' : 'US$'} {Number(c.limite).toLocaleString('es-PE', { minimumFractionDigits: 2 })}</td>
                        <td>{c.estado}</td>
                        <td>
                          <button className="accion-link" onClick={() => editar(c)}>Editar</button>
                          {' / '}
                          <button className="accion-link" onClick={() => eliminar(c.id)}>Eliminar</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="nota-demo">Demostración local: los registros no se guardan en la base de datos.</p>
            </>
          ) : (
            <section className="panel-vacio">
              <h1>{vista}</h1>
              <p>Esta pantalla se integrará siguiendo su mockup original.</p>
              <button className="btn-primario" onClick={() => setVista('Clientes')}>
                Volver a clientes
              </button>
            </section>
          )}
        </main>
      </div>
    </div>
  )
}

export default App
