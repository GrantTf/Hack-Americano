import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard, Permisos, PermisosGuard } from '../auth/index.js';
import { CambioUsuarioDto, CrearUsuarioDto, FiltrosUsuariosDto } from './dto.js';
import { UsuariosService } from './usuarios.service.js';

@ApiTags('usuarios')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermisosGuard)
@Permisos('usuarios:gestionar')
@Controller('usuarios')
export class UsuariosController {
  constructor(private readonly usuarios: UsuariosService) {}

  @Get()
  listar(@Query() f: FiltrosUsuariosDto) {
    return this.usuarios.listar(f);
  }

  @Post()
  crear(@Body() d: CrearUsuarioDto) {
    return this.usuarios.crear(d);
  }

  @Patch(':id')
  cambiar(@Param('id', ParseIntPipe) id: number, @Body() c: CambioUsuarioDto) {
    return this.usuarios.cambiar(id, c);
  }
}
