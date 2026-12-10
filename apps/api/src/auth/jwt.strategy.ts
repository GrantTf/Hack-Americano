import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { UsuarioJwt } from './usuario-jwt.js';
import { secretoJwt } from './secreto.js';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secretoJwt(),
    });
  }

  /** Solo sesiones de usuario: el permiso temporal del código de correo no sirve como sesión. */
  validate(payload: UsuarioJwt & { tipo?: string }): UsuarioJwt {
    if (payload.tipo || typeof payload.sub !== 'number' || !payload.rol) throw new UnauthorizedException();
    return payload;
  }
}
