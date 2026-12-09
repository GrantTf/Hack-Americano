import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PublicoService } from './publico.service.js';

// Sin login. Solo agregados, mínimo 5 inmuebles por grupo (Ley 1581). Nunca ids, direcciones ni coordenadas.
@ApiTags('publico')
@Controller('publico')
export class PublicoController {
  constructor(private readonly publico: PublicoService) {}

  @Get('resumen')
  resumen() {
    return this.publico.resumen();
  }

  @Get('barrios')
  barrios() {
    return this.publico.barrios();
  }

  @Get('alertas')
  alertas() {
    return this.publico.alertas();
  }
}
