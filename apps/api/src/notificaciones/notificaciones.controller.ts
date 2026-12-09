import { Body, Controller, Delete, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiConflictResponse, ApiCreatedResponse, ApiNotFoundResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import * as R from '../comun/respuestas.js';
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
  @ApiCreatedResponse({ type: R.DispositivoRegistrado })
  registrar(@Body() d: RegistroDispositivoDto, @UsuarioActual() u?: UsuarioJwt) {
    return this.notif.registrarDispositivo(d, u);
  }

  @Delete('dispositivos/:token')
  @UseGuards(JwtOpcionalGuard, PermisosGuard)
  @Permisos('dispositivos:registrar')
  @ApiOkResponse({ type: R.Ok })
  @ApiNotFoundResponse({ type: R.ErrorRespuesta })
  borrar(@Param('token') token: string) {
    return this.notif.borrarDispositivo(token);
  }

  @Post('notificaciones/zona')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermisosGuard)
  @Permisos('notificaciones:enviar')
  @ApiCreatedResponse({ type: R.Notificacion })
  zona(@Body() d: NotificarZonaDto) {
    return this.notif.notificarZona(d);
  }

  @Post('notificaciones/hogar')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermisosGuard)
  @Permisos('notificaciones:enviar')
  @ApiCreatedResponse({ type: R.Notificacion })
  @ApiConflictResponse({ type: R.ErrorRespuesta, description: 'El hogar no aceptó notificaciones (queda registrada como bloqueada)' })
  hogar(@Body() d: NotificarHogarDto) {
    return this.notif.notificarHogar(d);
  }

  @Get('notificaciones')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermisosGuard)
  @Permisos('notificaciones:leer')
  @ApiOkResponse({ type: [R.Notificacion] })
  historial(@Query() f: FiltrosNotificacionesDto) {
    return this.notif.historial(f);
  }
}
