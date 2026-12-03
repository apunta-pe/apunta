/**
 * Envío de correos (códigos de verificación).
 *
 * - Producción: la API HTTPS de Brevo, con `BREVO_API_KEY` y `CORREO_REMITENTE` (un remitente
 *   verificado en Brevo). Se usa HTTPS y no SMTP porque el plan gratuito de Render bloquea SMTP.
 * - Desarrollo: sin esas variables, el código se muestra en la consola del backend.
 * - Producción sin configurar: no hay envío y la verificación por correo queda apagada.
 */

export interface Correo {
  para: string;
  asunto: string;
  texto: string;
  html: string;
}

export interface EnviadorCorreo {
  enviar(correo: Correo): Promise<void>;
}

const URL_BREVO = 'https://api.brevo.com/v3/smtp/email';

export function crearEnviadorBrevo(apiKey: string, remitente: string, fetchFn: typeof fetch = fetch): EnviadorCorreo {
  return {
    async enviar(c) {
      const res = await fetchFn(URL_BREVO, {
        method: 'POST',
        headers: { 'api-key': apiKey, 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({
          sender: { name: 'Apunta', email: remitente },
          to: [{ email: c.para }],
          subject: c.asunto,
          textContent: c.texto,
          htmlContent: c.html,
        }),
      });
      if (!res.ok) {
        const detalle = await res.text().catch(() => '');
        throw new Error(`Brevo respondió ${res.status}: ${detalle.slice(0, 200)}`);
      }
    },
  };
}

/** Muestra el correo en la consola. Solo para desarrollo local. */
export const enviadorConsola: EnviadorCorreo = {
  async enviar(c) {
    console.log(`\n[correo de desarrollo] para ${c.para} · ${c.asunto}\n${c.texto}\n`);
  },
};

export function esProduccion(env: Record<string, string | undefined>): boolean {
  return !!env.RENDER || env.NODE_ENV === 'production';
}

/** El enviador según el entorno, o null si en producción no está configurado. */
export function crearEnviadorCorreo(env: Record<string, string | undefined> = process.env): EnviadorCorreo | null {
  const apiKey = env.BREVO_API_KEY?.trim();
  const remitente = env.CORREO_REMITENTE?.trim();
  if (apiKey && remitente) return crearEnviadorBrevo(apiKey, remitente);
  return esProduccion(env) ? null : enviadorConsola;
}

/** Oculta parte del correo para mostrarlo en pantalla: jo***@gmail.com */
export function ocultarCorreo(correo: string): string {
  const [local, dominio] = correo.split('@');
  if (!dominio) return '***';
  return `${local.slice(0, 2)}***@${dominio}`;
}

export function correoDeCodigo(codigo: string, proposito: 'INGRESO' | 'CLAVE', usuario: string): Omit<Correo, 'para'> {
  const accion = proposito === 'INGRESO' ? 'ingresar a Apunta' : 'cambiar su clave de Apunta';
  const asunto = proposito === 'INGRESO' ? `${codigo} es su código para ingresar a Apunta` : `${codigo} es su código para cambiar su clave`;
  const texto = [
    `Hola, ${usuario}:`,
    '',
    `Su código para ${accion} es: ${codigo}`,
    '',
    'Vence en 10 minutos y sirve una sola vez.',
    'Si usted no lo pidió, ignore este correo: nadie puede entrar sin su clave.',
  ].join('\n');
  const html = `<div style="font-family:Arial,sans-serif;max-width:480px;color:#17171c">
  <p style="font-size:20px;font-weight:700;margin:0 0 16px">Apunta</p>
  <p>Hola, ${usuario}:</p>
  <p>Su código para ${accion} es:</p>
  <p style="font-family:Consolas,monospace;font-size:32px;font-weight:700;letter-spacing:6px;margin:16px 0;color:#c8102e">${codigo}</p>
  <p>Vence en 10 minutos y sirve una sola vez.</p>
  <p style="color:#5f5c68;font-size:13px">Si usted no lo pidió, ignore este correo: nadie puede entrar sin su clave.</p>
</div>`;
  return { asunto, texto, html };
}
