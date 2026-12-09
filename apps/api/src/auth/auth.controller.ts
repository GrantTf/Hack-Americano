import { Body, Controller, Get, HttpCode, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service.js';
import { CambioPerfilDto, LoginDto, RegistroDto } from './dto.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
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
  login(@Body() d: LoginDto) {
    return this.auth.login(d.email, d.password);
  }

  @Post('auth/registro')
  registro(@Body() d: RegistroDto) {
    return this.auth.registro(d);
  }

  @Get('yo')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  yo(@UsuarioActual() u: UsuarioJwt) {
    return this.auth.yo(u.sub);
  }

  @Get('yo/hogar')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermisosGuard)
  @Permisos('mi_hogar:leer')
  miHogar(@UsuarioActual() u: UsuarioJwt) {
    return this.auth.miHogar(u.sub);
  }

  @Patch('yo')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermisosGuard)
  @Permisos('mi_perfil:editar')
  actualizarYo(@UsuarioActual() u: UsuarioJwt, @Body() c: CambioPerfilDto) {
    return this.auth.actualizarYo(u.sub, c);
  }
}
