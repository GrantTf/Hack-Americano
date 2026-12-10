import { Body, Controller, Get, HttpCode, Param, ParseIntPipe, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBadRequestResponse, ApiBearerAuth, ApiHeader, ApiOkResponse, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import * as R from '../comun/respuestas.js';
import { JwtAuthGuard, Permisos, PermisosGuard, UsuarioActual, type UsuarioJwt } from '../auth/index.js';
import { AlertasService } from './alertas.service.js';
import { CronGuard } from './cron.guard.js';
import { EnviarPropuestaDto, ListarPropuestasDto, SimularLluviaDto } from './dto.js';

@ApiTags('alertas')
@Controller('alertas')
export class AlertasController {
  constructor(private readonly alertas: AlertasService) {}

  // Vercel Cron llama con GET; POST queda para pruebas manuales.
  @Get('revisar-lluvia')
  @ApiHeader({ name: 'authorization', description: 'Bearer <CRON_SECRET>' })
  @UseGuards(CronGuard)
  @ApiOkResponse({ type: R.ResultadoRevision })
  @ApiUnauthorizedResponse({ type: R.ErrorRespuesta })
  revisarGet() {
    return this.alertas.revisar();
  }

  @Post('revisar-lluvia')
  @HttpCode(200)
  @ApiHeader({ name: 'x-cron-secret' })
  @UseGuards(CronGuard)
  @ApiOkResponse({ type: R.ResultadoRevision })
  @ApiUnauthorizedResponse({ type: R.ErrorRespuesta })
  revisarPost() {
    return this.alertas.revisar();
  }

  @Post('simular')
  @HttpCode(200)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermisosGuard)
  @Permisos('alertas:simular')
  @ApiOkResponse({ type: R.ResultadoSimulacion })
  @ApiBadRequestResponse({ type: R.ErrorRespuesta })
  simular(@Body() d: SimularLluviaDto) {
    return this.alertas.simular(d.id_zona, d.lluvia_mm);
  }

  // ---- Alertas propuestas por el sistema: solo salen cuando una persona las aprueba.
  @Get('propuestas')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermisosGuard)
  @Permisos('notificaciones:enviar')
  propuestas(@Query() q: ListarPropuestasDto) {
    return this.alertas.listarPropuestas(q.estado ?? 'pendiente');
  }

  @Post('propuestas/:id/enviar')
  @HttpCode(200)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermisosGuard)
  @Permisos('notificaciones:enviar')
  enviar(@Param('id', ParseIntPipe) id: number, @Body() d: EnviarPropuestaDto, @UsuarioActual() u: UsuarioJwt) {
    return this.alertas.enviarPropuesta(id, u.sub, d);
  }

  @Post('propuestas/:id/descartar')
  @HttpCode(200)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermisosGuard)
  @Permisos('notificaciones:enviar')
  descartar(@Param('id', ParseIntPipe) id: number, @UsuarioActual() u: UsuarioJwt) {
    return this.alertas.descartarPropuesta(id, u.sub);
  }
}
