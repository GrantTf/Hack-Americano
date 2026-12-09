import { Body, Controller, Get, Param, ParseArrayPipe, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard, Permisos, PermisosGuard } from '../auth/index.js';
import { AccionPlanDto } from './dto.js';
import { PlanesService } from './planes.service.js';

@ApiTags('planes')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermisosGuard)
@Controller('planes')
export class PlanesController {
  constructor(private readonly planes: PlanesService) {}

  @Get(':id_zona')
  @Permisos('planes:leer')
  plan(@Param('id_zona') idZona: string) {
    return this.planes.plan(idZona);
  }

  @Put(':id_zona')
  @Permisos('planes:editar')
  @ApiBody({ type: [AccionPlanDto] })
  reemplazar(
    @Param('id_zona') idZona: string,
    @Body(new ParseArrayPipe({ items: AccionPlanDto, whitelist: true })) acciones: AccionPlanDto[],
  ) {
    return this.planes.reemplazar(idZona, acciones);
  }
}
