import { Body, Controller, Get, HttpCode, Param, ParseArrayPipe, Post, Put, UseGuards } from '@nestjs/common';
import { ApiBadRequestResponse, ApiBearerAuth, ApiBody, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import * as R from '../comun/respuestas.js';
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
  @ApiOkResponse({ type: R.PlanZona })
  @ApiNotFoundResponse({ type: R.ErrorRespuesta })
  plan(@Param('id_zona') idZona: string) {
    return this.planes.plan(idZona);
  }

  @Put(':id_zona')
  @Permisos('planes:editar')
  @ApiBody({ type: [AccionPlanDto] })
  @ApiOkResponse({ type: R.PlanZona })
  @ApiBadRequestResponse({ type: R.ErrorRespuesta })
  reemplazar(
    @Param('id_zona') idZona: string,
    @Body(new ParseArrayPipe({ items: AccionPlanDto, whitelist: true })) acciones: AccionPlanDto[],
  ) {
    return this.planes.reemplazar(idZona, acciones);
  }

  @Post(':id_zona/sugerencia')
  @HttpCode(200)
  @Permisos('planes:editar')
  @ApiOperation({
    summary: 'Borrador de plan de intervención sugerido por QVAC',
    description: 'No guarda nada. Devuelve un borrador que el funcionario revisa y, si quiere, guarda con PUT /planes/:id_zona.',
  })
  @ApiNotFoundResponse({ type: R.ErrorRespuesta })
  sugerir(@Param('id_zona') idZona: string) {
    return this.planes.sugerir(idZona);
  }
}
