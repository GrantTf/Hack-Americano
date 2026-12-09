import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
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
  listar(@Query() f: FiltrosInmueblesDto) {
    return this.inmuebles.listar(f);
  }

  @Get(':id')
  detalle(@Param('id') id: string) {
    return this.inmuebles.detalle(id);
  }
}
