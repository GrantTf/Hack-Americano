import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiForbiddenResponse, ApiNotFoundResponse, ApiOkResponse, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import * as R from '../comun/respuestas.js';
import { JwtAuthGuard, Permisos, PermisosGuard } from '../auth/index.js';
import { FiltrosInmueblesDto } from './dto.js';
import { InmueblesService } from './inmuebles.service.js';

// Datos personales (Ley 1581): solo permiso inmuebles:leer (funcionario y admin).
@ApiTags('inmuebles')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermisosGuard)
@Permisos('inmuebles:leer')
@Controller('inmuebles')
export class InmueblesController {
  constructor(private readonly inmuebles: InmueblesService) {}

  @Get()
  @ApiOkResponse({ type: R.PaginaInmuebles })
  @ApiUnauthorizedResponse({ type: R.ErrorRespuesta })
  @ApiForbiddenResponse({ type: R.ErrorRespuesta })
  listar(@Query() f: FiltrosInmueblesDto) {
    return this.inmuebles.listar(f);
  }

  @Get(':id')
  @ApiOkResponse({ type: R.InmuebleDetalle })
  @ApiNotFoundResponse({ type: R.ErrorRespuesta })
  detalle(@Param('id') id: string) {
    return this.inmuebles.detalle(id);
  }
}
