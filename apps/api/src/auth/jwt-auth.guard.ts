import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { noAutorizado } from '../comun/errores.js';

/** Exige un JWT válido (401 si falta o expiró). */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  handleRequest<T>(err: unknown, user: T): T {
    if (err || !user) throw noAutorizado('Token ausente, inválido o vencido');
    return user;
  }
}
