import { Body, Controller, Get, HttpCode, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiConflictResponse, ApiTooManyRequestsResponse, ApiCreatedResponse, ApiForbiddenResponse, ApiNotFoundResponse, ApiOkResponse, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import * as R from '../comun/respuestas.js';
import { AuthService } from './auth.service.js';
import { CambioPerfilDto, LoginDto, RegistroDto } from './dto.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { LimiteLogin, LimiteRegistro } from './limite-intentos.guard.js';
import { Permisos } from './permisos.decorator.js';
import { PermisosGuard } from './permisos.guard.js';
import { UsuarioActual } from './usuario.decorator.js';
import type { UsuarioJwt } from './usuario-jwt.js';

@ApiTags('auth')
@Controller()
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('auth/login')
  @HttpCode(200)
  @UseGuards(LimiteLogin)
  @ApiOkResponse({ type: R.RespuestaLogin })
  @ApiTooManyRequestsResponse({ type: R.ErrorRespuesta, description: 'Más de 10 intentos en 15 min' })
  @ApiUnauthorizedResponse({ type: R.ErrorRespuesta })
  login(@Body() d: LoginDto) {
    return this.auth.login(d.email, d.password);
  }

  @Post('auth/registro')
  @UseGuards(LimiteRegistro)
  @ApiTooManyRequestsResponse({ type: R.ErrorRespuesta, description: 'Más de 5 intentos en 1 hora' })
  @ApiCreatedResponse({ type: R.RespuestaLogin })
  @ApiConflictResponse({ type: R.ErrorRespuesta, description: 'Correo ya registrado' })
  registro(@Body() d: RegistroDto) {
    return this.auth.registro(d);
  }

  @Get('yo')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOkResponse({ type: R.Perfil })
  @ApiUnauthorizedResponse({ type: R.ErrorRespuesta })
  yo(@UsuarioActual() u: UsuarioJwt) {
    return this.auth.yo(u.sub);
  }

  @Get('yo/hogar')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermisosGuard)
  @Permisos('mi_hogar:leer')
  @ApiOkResponse({ type: R.MiHogar })
  @ApiNotFoundResponse({ type: R.ErrorRespuesta, description: 'No vinculado a un hogar' })
  @ApiForbiddenResponse({ type: R.ErrorRespuesta })
  miHogar(@UsuarioActual() u: UsuarioJwt) {
    return this.auth.miHogar(u.sub);
  }

  @Patch('yo')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermisosGuard)
  @Permisos('mi_perfil:editar')
  @ApiOkResponse({ type: R.Perfil })
  actualizarYo(@UsuarioActual() u: UsuarioJwt, @Body() c: CambioPerfilDto) {
    return this.auth.actualizarYo(u.sub, c);
  }
}
