import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

// /auth/login, /auth/registro, /yo, /yo/hogar (spec de Gianca, día 1).
@ApiTags('auth')
@Controller()
export class AuthController {}
