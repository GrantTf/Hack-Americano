import { Injectable } from '@nestjs/common';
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

  validate(payload: UsuarioJwt): UsuarioJwt {
    return payload;
  }
}
