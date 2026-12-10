import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  JwtAuthGuard,
  JwtOpcionalGuard,
  LimiteReporte,
  Permisos,
  PermisosGuard,
  UsuarioActual,
  type UsuarioJwt,
} from '../auth/index.js';
import {
  ActualizarEstadoReporteDto,
  CrearReporteDto,
  ListarReportesQueryDto,
} from './reportes.dto.js';
import type { ResumenAdminQvac } from '../qvac/qvac.service.js';
import {
  type ListaReportesRespuesta,
  type ReporteCiudadano,
  ReportesService,
} from './reportes.service.js';
import type { GeoJsonFeatureCollection } from '../mapa/types/geojson.types.js';

@ApiTags('reportes')
@Controller('reportes')
export class ReportesController {
  constructor(private readonly reportesService: ReportesService) {}

  @Post()
  @UseGuards(LimiteReporte, JwtOpcionalGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Registrar reporte ciudadano de accidente con foto y coordenadas GPS',
    description:
      'Disponible con o sin sesión (protegido contra spam por límite de envíos). Permite a un ciudadano reportar deslizamientos, inundaciones o incendios forestales adjuntando la ubicación GPS donde se toma la foto. Cruza automáticamente zona/H3 y ejecuta triaje inicial con QVAC.',
  })
  @ApiOkResponse({ description: 'Reporte almacenado con zona, H3 y triaje QVAC' })
  crearReporte(
    @Body() dto: CrearReporteDto,
    @UsuarioActual() usuario?: UsuarioJwt,
  ): Promise<ReporteCiudadano> {
    return this.reportesService.crearReporte(dto, usuario);
  }

  @Get()
  @UseGuards(JwtAuthGuard, PermisosGuard)
  @Permisos('inmuebles:leer')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Listar reportes ciudadanos almacenados (solo administrador/funcionario)',
  })
  listarReportes(@Query() query: ListarReportesQueryDto): Promise<ListaReportesRespuesta> {
    return this.reportesService.listarReportes(query);
  }

  @Get('geojson')
  @UseGuards(JwtAuthGuard, PermisosGuard)
  @Permisos('inmuebles:leer')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'GeoJSON de reportes ciudadanos georreferenciados (EPSG:4326)',
  })
  obtenerGeoJson(): Promise<GeoJsonFeatureCollection<Record<string, unknown>>> {
    return this.reportesService.obtenerGeoJsonReportes();
  }

  @Post('analizar-resumen')
  @UseGuards(JwtAuthGuard, PermisosGuard)
  @Permisos('notificaciones:enviar')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Ejecutar análisis ejecutivo con QVAC sobre todos los reportes ciudadanos (admin/funcionario)',
  })
  analizarResumen(): Promise<ResumenAdminQvac> {
    return this.reportesService.analizarResumenConQvac();
  }

  @Patch(':id/estado')
  @UseGuards(JwtAuthGuard, PermisosGuard)
  @Permisos('notificaciones:enviar')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Actualizar estado de un reporte ciudadano (admin/funcionario)' })
  actualizarEstado(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ActualizarEstadoReporteDto,
  ): Promise<ReporteCiudadano> {
    return this.reportesService.actualizarEstado(id, dto.estado);
  }

  @Post(':id/analizar')
  @UseGuards(JwtAuthGuard, PermisosGuard)
  @Permisos('notificaciones:enviar')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Re-analizar un reporte específico con QVAC (admin/funcionario)' })
  reanalizar(@Param('id', ParseIntPipe) id: number): Promise<ReporteCiudadano> {
    return this.reportesService.reanalizarConQvac(id);
  }
}
