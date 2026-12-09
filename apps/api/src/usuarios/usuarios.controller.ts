import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiConflictResponse, ApiCreatedResponse, ApiForbiddenResponse, ApiNotFoundResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import * as R from '../comun/respuestas.js';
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
  @ApiOkResponse({ type: R.PaginaUsuarios })
  @ApiForbiddenResponse({ type: R.ErrorRespuesta })
  listar(@Query() f: FiltrosUsuariosDto) {
    return this.usuarios.listar(f);
  }

  @Post()
  @ApiCreatedResponse({ type: R.UsuarioAdmin })
  @ApiConflictResponse({ type: R.ErrorRespuesta })
  crear(@Body() d: CrearUsuarioDto) {
    return this.usuarios.crear(d);
  }

  @Patch(':id')
  @ApiOkResponse({ type: R.UsuarioAdmin })
  @ApiNotFoundResponse({ type: R.ErrorRespuesta })
  cambiar(@Param('id', ParseIntPipe) id: number, @Body() c: CambioUsuarioDto) {
    return this.usuarios.cambiar(id, c);
  }
}
