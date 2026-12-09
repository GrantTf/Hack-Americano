import { Controller, Get, Param } from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import type { Zona } from '@territorio/shared';
import { MapaService } from './mapa.service.js';

@ApiTags('zonas')
@Controller('zonas')
export class ZonasController {
  constructor(private readonly mapaService: MapaService) {}

  @Get()
  @ApiOperation({
    summary: 'Listar zonas de amenaza con conteos por nivel de riesgo',
  })
  @ApiOkResponse({ description: 'Lista de zonas con métricas agregadas' })
  listarZonas(): Promise<Zona[]> {
    return this.mapaService.listarZonas();
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Obtener detalle agregado de una zona de amenaza',
  })
  @ApiParam({ name: 'id', example: 'ZI-04', description: 'Identificador de la zona' })
  @ApiOkResponse({ description: 'Resumen agregado de la zona solicitada' })
  @ApiNotFoundResponse({ description: 'Zona no encontrada (404)' })
  obtenerZona(@Param('id') id: string): Promise<Zona> {
    return this.mapaService.obtenerZona(id);
  }
}
