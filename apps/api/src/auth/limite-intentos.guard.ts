import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

/**
 * Límite de intentos para login y registro (fuerza bruta de contraseñas y spam de cuentas).
 *
 * En Vercel la petición llega por el proxy: `req.ip` sería la IP interna y todos los usuarios
 * compartirían el mismo contador. Por eso se usa la IP real del cliente desde `x-real-ip` o el
 * primer valor de `x-forwarded-for`, que Vercel sobrescribe (el cliente no puede falsificarlos).
 *
 * La clave es IP + correo: la web llama a la API desde el servidor de Next (todas sus peticiones
 * llegan con la misma IP), así que contar solo por IP bloquearía a todos los usuarios de la web a la vez.
 * Con IP + correo se frena la fuerza bruta contra una cuenta sin afectar a los demás.
 *
 * El contador vive en memoria de cada instancia: con varias instancias el límite efectivo puede ser
 * algo mayor, pero corta los ataques automatizados sin depender de otro servicio.
 */
@Injectable()
export class LimiteIntentosGuard extends ThrottlerGuard {
  protected override getTracker(req: Record<string, any>): Promise<string> {
    const headers = (req.headers ?? {}) as Record<string, string | string[] | undefined>;
    const real = headers['x-real-ip'];
    const reenviada = headers['x-forwarded-for'];
    const primera = (v: string | string[] | undefined) =>
      (Array.isArray(v) ? v[0] : v)?.split(',')[0]?.trim() || undefined;
    const ip = primera(real) ?? primera(reenviada) ?? req.ip ?? 'desconocida';
    const body = (req.body ?? {}) as { email?: unknown };
    const correo = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    return Promise.resolve(`${ip}|${correo}`);
  }

  /** Respuesta 429 con el formato de error del contrato ({ error, codigo }). */
  protected override throwThrottlingException(): Promise<void> {
    throw new HttpException(
      { error: 'Demasiados intentos. Espera un minuto y vuelve a intentarlo.', codigo: 'INVALIDO' },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}
