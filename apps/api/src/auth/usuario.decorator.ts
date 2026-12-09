import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { UsuarioJwt } from './usuario-jwt.js';

/** Inyecta el payload del JWT (req.user). Usar detrás de JwtAuthGuard. */
export const UsuarioActual = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): UsuarioJwt | undefined => ctx.switchToHttp().getRequest().user,
);
