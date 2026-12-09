import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { Response } from 'express';

const CODIGO: Record<number, string> = { 400: 'INVALIDO', 401: 'NO_AUTORIZADO', 403: 'NO_AUTORIZADO', 404: 'NO_ENCONTRADO', 409: 'INVALIDO' };

/** Toda respuesta de error sale como { error, codigo } (api.md). Nunca expone datos de hogares en logs. */
@Catch()
export class FiltroErrores implements ExceptionFilter {
  private readonly log = new Logger('Errores');

  catch(ex: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    if (ex instanceof HttpException) {
      const status = ex.getStatus();
      const cuerpo = ex.getResponse() as { error?: unknown; codigo?: string; message?: unknown } | string;
      if (typeof cuerpo === 'object' && typeof cuerpo.error === 'string' && cuerpo.codigo) {
        return res.status(status).json({ error: cuerpo.error, codigo: cuerpo.codigo });
      }
      const msg = typeof cuerpo === 'string' ? cuerpo : cuerpo.message;
      return res.status(status).json({
        error: Array.isArray(msg) ? msg.join('; ') : typeof msg === 'string' ? msg : ex.message,
        codigo: CODIGO[status] ?? 'INVALIDO',
      });
    }
    this.log.error(ex instanceof Error ? ex.stack : String(ex));
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({ error: 'Error interno', codigo: 'INVALIDO' });
  }
}
