import type { ErrorRequestHandler } from 'express';

export class ErrorHttp extends Error {
  constructor(public readonly estado: number, mensaje: string) {
    super(mensaje);
  }
}

export function mensajeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export const manejarError: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }
  if (error instanceof ErrorHttp) {
    res.status(error.estado).json({ error: error.message });
    return;
  }

  console.error(mensajeError(error));
  const codigo = String(error?.code ?? '');
  if (codigo === '23505' || codigo === '11000') {
    res.status(409).json({ error: 'Ya existe un registro con ese valor único' });
  } else if (/^2[23]/.test(codigo)) {
    res.status(400).json({ error: 'Datos inválidos o incumplimiento de una restricción' });
  } else if (Number.isInteger(error?.status) && error.status >= 400 && error.status < 500) {
    res.status(error.status).json({ error: 'Solicitud inválida' });
  } else {
    const caido = error?.name?.startsWith('Mongo')
      || ['ServiceUnavailable', 'SessionExpired', 'ECONNREFUSED', 'ETIMEDOUT', 'ECONNRESET'].includes(codigo)
      || /^08/.test(codigo);
    res.status(caido ? 503 : 500).json({ error: 'Error en la base de datos o en el servidor' });
  }
};
