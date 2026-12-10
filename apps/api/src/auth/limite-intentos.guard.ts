import { HttpException, HttpStatus, Injectable, mixin } from '@nestjs/common';
import type { CanActivate, ExecutionContext, Type } from '@nestjs/common';

/**
 * Límite de intentos para login y registro (fuerza bruta de contraseñas y spam de cuentas).
 *
 * Hecho a mano, sin @nestjs/throttler: ese paquete es CommonJS y hace require de @nestjs/common,
 * que en Nest 12 es solo ESM. En Vercel eso tumbó la API (ERR_REQUIRE_ESM) aunque los tests pasaban.
 *
 * Clave = IP real del cliente + correo. En Vercel la IP real llega en `x-real-ip` o en el primer
 * valor de `x-forwarded-for` (Vercel los sobrescribe). La web llama a la API desde el servidor de
 * Next, así que todas sus peticiones comparten IP: contar solo por IP bloquearía a todos a la vez.
 *
 * Ventana fija en memoria por instancia: con varias instancias el límite efectivo puede ser algo
 * mayor, pero corta ataques automatizados sin depender de otro servicio.
 */
export interface OpcionesLimite {
  /** Intentos permitidos por ventana. */
  maximo: number;
  /** Duración de la ventana en milisegundos. */
  ventanaMs: number;
  /** Máximo de claves guardadas antes de limpiar las vencidas (evita crecer sin límite). */
  maxClaves?: number;
}

interface Registro {
  cuenta: number;
  reinicio: number;
}

type Cabeceras = Record<string, string | string[] | undefined>;

function primera(v: string | string[] | undefined): string | undefined {
  return (Array.isArray(v) ? v[0] : v)?.split(',')[0]?.trim() || undefined;
}

export function claveCliente(req: { headers?: Cabeceras; ip?: string; body?: unknown }): string {
  const h = req.headers ?? {};
  const ip = primera(h['x-real-ip']) ?? primera(h['x-forwarded-for']) ?? req.ip ?? 'desconocida';
  const body = (req.body ?? {}) as { email?: unknown };
  const correo = typeof body.email === 'string' ? body.email.trim().toLowerCase().slice(0, 254) : '';
  return `${ip}|${correo}`;
}

export function LimiteIntentos(opciones: OpcionesLimite): Type<CanActivate> {
  const { maximo, ventanaMs, maxClaves = 10_000 } = opciones;

  @Injectable()
  class LimiteIntentosGuard implements CanActivate {
    readonly registros = new Map<string, Registro>();

    canActivate(ctx: ExecutionContext): boolean {
      const http = ctx.switchToHttp();
      const req = http.getRequest();
      const res = http.getResponse();
      const ahora = Date.now();
      const clave = claveCliente(req);

      if (this.registros.size >= maxClaves) {
        for (const [k, r] of this.registros) if (r.reinicio <= ahora) this.registros.delete(k);
        if (this.registros.size >= maxClaves) this.registros.clear();
      }

      let r = this.registros.get(clave);
      if (!r || r.reinicio <= ahora) {
        r = { cuenta: 0, reinicio: ahora + ventanaMs };
        this.registros.set(clave, r);
      }
      r.cuenta += 1;

      if (r.cuenta > maximo) {
        const segundos = Math.max(1, Math.ceil((r.reinicio - ahora) / 1000));
        res?.setHeader?.('Retry-After', String(segundos));
        const minutos = Math.ceil(segundos / 60);
        throw new HttpException(
          {
            error: `Demasiados intentos. Vuelve a intentarlo en ${minutos} minuto${minutos === 1 ? '' : 's'}.`,
            codigo: 'INVALIDO',
          },
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
      return true;
    }
  }

  return mixin(LimiteIntentosGuard);
}

/** Login: 10 intentos cada 15 minutos por IP + correo. */
export const LimiteLogin = LimiteIntentos({ maximo: 10, ventanaMs: 15 * 60_000 });
/** Registro: 5 intentos cada hora por IP + correo. */
export const LimiteRegistro = LimiteIntentos({ maximo: 5, ventanaMs: 60 * 60_000 });
/** Reportes ciudadanos (se pueden enviar sin cuenta): 10 cada hora por IP + correo. */
export const LimiteReporte = LimiteIntentos({ maximo: 10, ventanaMs: 60 * 60_000 });
