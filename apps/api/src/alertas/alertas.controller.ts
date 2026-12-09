import { Body, Controller, Get, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiBadRequestResponse, ApiBearerAuth, ApiHeader, ApiOkResponse, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import * as R from '../comun/respuestas.js';
import { JwtAuthGuard, Permisos, PermisosGuard } from '../auth/index.js';
import { AlertasService } from './alertas.service.js';
import { CronGuard } from './cron.guard.js';
import { SimularLluviaDto } from './dto.js';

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
}
