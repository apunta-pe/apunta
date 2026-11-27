/** Ayuda y asistencia: guía de uso, reglas de cálculo y fórmulas. */
export function AyudaPagina() {
  return (
    <article className="ayuda-pagina">
      <h1>Ayuda</h1>
      <p className="nota">
        En cada formulario, el ícono <span className="ayuda ayuda-ejemplo">?</span> explica qué debe ingresar en ese campo. Pase el mouse sobre él o selecciónelo con el teclado.
      </p>

      <section className="panel-formulario">
        <h2>¿Qué es Apunta?</h2>
        <p>
          Reemplaza el cuaderno de fiados: cada tienda registra a sus clientes, les da crédito con una tasa pactada y el sistema calcula los intereses, las cuotas, la mora y lo
          que cada cliente debe pagar en su fecha de pago.
        </p>
      </section>

      <section className="panel-formulario">
        <h2>Primeros pasos (administrador de tienda)</h2>
        <ol>
          <li>
            <strong>Productos:</strong> registre lo que vende a crédito, con su precio al contado y su precio de lista (crédito).
          </li>
          <li>
            <strong>Clientes:</strong> registre a cada cliente con su tasa de interés, tasa moratoria, límite de crédito, máximo de meses, día de corte y día de pago.
          </li>
          <li>
            <strong>Nueva compra:</strong> elija el cliente, los productos y la forma de pago. Presione <em>Calcular</em>, revise el interés o el plan de pagos y confirme.
          </li>
          <li>
            <strong>Listados de pago:</strong> pasada la fecha de corte, el sistema arma el listado de cada cliente. Cuando el cliente pague, ábralo y registre el pago.
          </li>
        </ol>
      </section>

      <section className="panel-formulario">
        <h2>Reglas que aplica el sistema</h2>
        <ul>
          <li>Año de 360 días y mes comercial de 30 días. Montos con 2 decimales; tasas con 7 decimales.</li>
          <li>Las compras usan el precio de lista. No se permite una compra que supere el crédito disponible del cliente.</li>
          <li>Una compra hasta la fecha y hora de corte se paga en la fecha de pago siguiente; una compra posterior al corte, al mes siguiente.</li>
          <li>Fin de mes: un solo pago con interés por los días entre la compra y la fecha de pago.</li>
          <li>
            En cuotas: desde la compra hasta la fecha de pago hay un periodo de gracia total; su interés se suma a la deuda y luego se calcula la cuota por el método francés. La
            primera cuota vence un mes después. Requiere que el cliente haya pactado la capitalización.
          </li>
          <li>Si se paga después de la fecha de pago, se cobra interés moratorio por los días de atraso, como un ítem aparte.</li>
          <li>No se aceptan pagos parciales. Cada pago se aplica primero a la mora, luego al interés y al final al capital.</li>
        </ul>
      </section>

      <section className="panel-formulario">
        <h2>Fórmulas</h2>
        <table className="tabla-formulas">
          <tbody>
            <tr>
              <td>Tasa nominal a efectiva</td>
              <td>
                <code>TEA = (1 + TNA / m)^m − 1</code>, con m = 360 / días de capitalización
              </td>
            </tr>
            <tr>
              <td>Tasa efectiva mensual</td>
              <td>
                <code>TEM = (1 + TEA)^(30/360) − 1</code>
              </td>
            </tr>
            <tr>
              <td>Interés de compra a fin de mes</td>
              <td>
                <code>I = P · [(1 + TEA)^(d/360) − 1]</code>, d = días hasta la fecha de pago
              </td>
            </tr>
            <tr>
              <td>Capitalización de la gracia</td>
              <td>
                <code>S = P · (1 + TEA)^(d/360)</code>
              </td>
            </tr>
            <tr>
              <td>Cuota (método francés)</td>
              <td>
                <code>R = S · TEM / (1 − (1 + TEM)^(−n))</code>
              </td>
            </tr>
            <tr>
              <td>Interés moratorio</td>
              <td>
                <code>M = D · [(1 + TEA mora)^(dm/360) − 1]</code>, D = total vencido, dm = días de atraso
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      <section className="panel-formulario">
        <h2>Asistencia técnica</h2>
        <p>
          Si algo no funciona, anote la pantalla, los datos que ingresó y el mensaje que vio, y comuníquese con el administrador del sistema. Cada operación queda registrada en la
          bitácora, lo que permite revisar lo ocurrido.
        </p>
      </section>
    </article>
  );
}
