import { Body, Controller, Delete, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard, JwtOpcionalGuard, Permisos, PermisosGuard, UsuarioActual, type UsuarioJwt } from '../auth/index.js';
import { FiltrosNotificacionesDto, NotificarHogarDto, NotificarZonaDto, RegistroDispositivoDto } from './dto.js';
import { NotificacionesService } from './notificaciones.service.js';

@ApiTags('notificaciones')
@Controller()
export class NotificacionesController {
  constructor(private readonly notif: NotificacionesService) {}

  // Público: cualquiera puede recibir alertas de zona. Si viene token, se asocia al usuario.
  @Post('dispositivos')
  @UseGuards(JwtOpcionalGuard, PermisosGuard)
  @Permisos('dispositivos:registrar')
  registrar(@Body() d: RegistroDispositivoDto, @UsuarioActual() u?: UsuarioJwt) {
    return this.notif.registrarDispositivo(d, u);
  }

  @Delete('dispositivos/:token')
  @UseGuards(JwtOpcionalGuard, PermisosGuard)
  @Permisos('dispositivos:registrar')
  borrar(@Param('token') token: string) {
    return this.notif.borrarDispositivo(token);
  }

  @Post('notificaciones/zona')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermisosGuard)
  @Permisos('notificaciones:enviar')
  zona(@Body() d: NotificarZonaDto) {
    return this.notif.notificarZona(d);
  }

  @Post('notificaciones/hogar')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermisosGuard)
  @Permisos('notificaciones:enviar')
  hogar(@Body() d: NotificarHogarDto) {
    return this.notif.notificarHogar(d);
  }

  @Get('notificaciones')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermisosGuard)
  @Permisos('notificaciones:leer')
  historial(@Query() f: FiltrosNotificacionesDto) {
    return this.notif.historial(f);
  }
}
