import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Permiso, Rol } from '@territorio/shared';
import { puedeApi } from './permisos-roles.js';
import { PERMISOS_KEY } from './permisos.decorator.js';
import type { UsuarioJwt } from './usuario-jwt.js';

/**
 * Revisa los permisos de @Permisos(...) contra PERMISOS_POR_ROL_API (copia de la tabla de @territorio/shared).
 * Va después de JwtAuthGuard: @UseGuards(JwtAuthGuard, PermisosGuard).
 * Sin usuario se evalúa como 'anonimo' (401 si no alcanza); con usuario sin permiso, 403.
 */
@Injectable()
export class PermisosGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const requeridos = this.reflector.getAllAndOverride<Permiso[] | undefined>(PERMISOS_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (!requeridos?.length) return true;

    const usuario = ctx.switchToHttp().getRequest<{ user?: UsuarioJwt }>().user;
    const rol: Rol = usuario?.rol ?? 'anonimo';
    if (requeridos.every((p) => puedeApi(rol, p))) return true;

    if (!usuario) throw new UnauthorizedException({ error: 'Inicia sesión', codigo: 'NO_AUTORIZADO' });
    throw new ForbiddenException({ error: 'Sin permiso', codigo: 'NO_AUTORIZADO' });
  }
}
