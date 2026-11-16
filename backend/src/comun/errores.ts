import type { ErrorRequestHandler } from 'express';

/** Error con código HTTP que la API devuelve tal cual al cliente. */
export class ErrorHttp extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ErrorHttp';
  }
}

/** Último middleware de la app: convierte cualquier error en una respuesta JSON. */
export const manejadorDeErrores: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ErrorHttp) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor' });
};
