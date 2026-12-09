import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import * as R from '../comun/respuestas.js';
import { PublicoService } from './publico.service.js';

// Sin login. Solo agregados, mínimo 5 inmuebles por grupo (Ley 1581). Nunca ids, direcciones ni coordenadas.
@ApiTags('publico')
@Controller('publico')
export class PublicoController {
  constructor(private readonly publico: PublicoService) {}

  @Get('resumen')
  @ApiOkResponse({ type: R.PublicoResumen })
  resumen() {
    return this.publico.resumen();
  }

  @Get('barrios')
  @ApiOkResponse({ type: R.PublicoBarrios })
  barrios() {
    return this.publico.barrios();
  }

  @Get('impacto')
  @ApiOkResponse({ type: R.ImpactoPlan })
  impacto() {
    return this.publico.impacto();
  }

  @Get('alertas')
  @ApiOkResponse({ type: [R.Alerta] })
  alertas() {
    return this.publico.alertas();
  }
}
