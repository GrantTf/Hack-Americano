import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/** Lee el JWT si viene, pero deja pasar sin él (req.user queda vacío = anónimo). */
@Injectable()
export class JwtOpcionalGuard extends AuthGuard('jwt') {
  handleRequest<T>(_err: unknown, user: T): T {
    return user || (undefined as T);
  }
}
