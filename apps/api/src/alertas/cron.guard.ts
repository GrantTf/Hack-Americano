import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { timingSafeEqual } from 'node:crypto';
import { noAutorizado } from '../comun/errores.js';

const igual = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/**
 * Solo el cron: Vercel manda `Authorization: Bearer <CRON_SECRET>`; también se acepta `x-cron-secret`
 * para pruebas manuales (ver docs/sdd/cambios/2026-12-09-1750-gianca-cron-vercel.md).
 */
@Injectable()
export class CronGuard implements CanActivate {
  canActivate(ctx: ExecutionContext): boolean {
    const secreto = process.env.CRON_SECRET;
    const req = ctx.switchToHttp().getRequest<{ headers: Record<string, string | undefined> }>();
    const dado = req.headers['x-cron-secret'] ?? req.headers.authorization?.replace(/^Bearer\s+/i, '');
    if (!secreto || !dado || !igual(dado, secreto)) throw noAutorizado('Solo el cron');
    return true;
  }
}
