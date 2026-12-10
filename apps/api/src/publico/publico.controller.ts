import { Controller, Get, Header } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import * as R from '../comun/respuestas.js';
import { PublicoService } from './publico.service.js';
import { impactoACsv } from './impacto-csv.js';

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

  /** Mismo impacto en CSV (una fila por zona + TOTAL), para descargar desde la app y la web. */
  @Get('impacto.csv')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="impacto-plan-geovigia.csv"')
  @Header('Cache-Control', 'public, max-age=300')
  @ApiOkResponse({ description: 'CSV con el impacto por zona y el total' })
  async impactoCsv(): Promise<string> {
    return impactoACsv(await this.publico.impacto());
  }

  @Get('alertas')
  @ApiOkResponse({ type: [R.Alerta] })
  alertas() {
    return this.publico.alertas();
  }
}
