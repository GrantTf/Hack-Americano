import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { JwtAuthGuard, Permisos, PermisosGuard } from '../auth/index.js';
import { MapaInmueblesQueryDto } from './dto/mapa-inmuebles-query.dto.js';
import { MapaService } from './mapa.service.js';
import type {
  EstacionMapaProperties,
  GeoJsonFeatureCollection,
  InmuebleMapaProperties,
  PublicoMapaProperties,
  ZonaMapaProperties,
} from './types/geojson.types.js';

@ApiTags('mapa')
@Controller('mapa')
export class MapaController {
  constructor(private readonly mapaService: MapaService) {}

  @Get('zonas')
  @ApiOperation({
    summary: 'GeoJSON de zonas de amenaza y cauces (EPSG:4326)',
    description:
      'Devuelve una FeatureCollection pública con los polígonos de amenaza y líneas de cauce.',
  })
  @ApiOkResponse({ description: 'FeatureCollection GeoJSON de zonas y cauces' })
  obtenerMapaZonas(): Promise<GeoJsonFeatureCollection<ZonaMapaProperties>> {
    return this.mapaService.obtenerMapaZonas();
  }

  @Get('inmuebles')
  @UseGuards(JwtAuthGuard, PermisosGuard)
  @Permisos('inmuebles:leer')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'GeoJSON de inmuebles priorizados (solo funcionario/admin)',
    description:
      'Devuelve los puntos de inmuebles en EPSG:4326 filtrables por zona, barrio, tipo de amenaza, nivel, puntaje mínimo, construcción nueva y bbox.',
  })
  @ApiOkResponse({ description: 'FeatureCollection GeoJSON de puntos de inmuebles' })
  @ApiUnauthorizedResponse({ description: 'Token JWT ausente o inválido (401)' })
  @ApiForbiddenResponse({ description: 'Rol sin permiso inmuebles:leer (403)' })
  obtenerMapaInmuebles(
    @Query() query: MapaInmueblesQueryDto,
  ): Promise<GeoJsonFeatureCollection<InmuebleMapaProperties>> {
    return this.mapaService.obtenerMapaInmuebles(query);
  }

  @Get('estaciones')
  @ApiOperation({
    summary: 'GeoJSON de estaciones de lluvia con lectura de la última hora',
    description:
      'Devuelve las estaciones pluviométricas públicas con zonas cubiertas y lluvia acumulada en la última hora.',
  })
  @ApiOkResponse({ description: 'FeatureCollection GeoJSON de estaciones de lluvia' })
  obtenerMapaEstaciones(): Promise<GeoJsonFeatureCollection<EstacionMapaProperties>> {
    return this.mapaService.obtenerMapaEstaciones();
  }

  @Get('publico')
  @ApiOperation({
    summary: 'GeoJSON público de zonas con cifras agregadas (Ley 1581)',
    description:
      'Devuelve únicamente polígonos de zonas con mínimo 5 inmuebles y métricas agregadas; nunca incluye puntos individuales de inmuebles.',
  })
  @ApiOkResponse({ description: 'FeatureCollection GeoJSON pública agregada por zona' })
  obtenerMapaPublico(): Promise<GeoJsonFeatureCollection<PublicoMapaProperties>> {
    return this.mapaService.obtenerMapaPublico();
  }
}
