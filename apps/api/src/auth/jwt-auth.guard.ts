import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/** Exige un JWT válido (401 si falta o expiró). */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
