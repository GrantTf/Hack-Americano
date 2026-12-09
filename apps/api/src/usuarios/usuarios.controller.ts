import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

// Dueño: Gianca. /usuarios (permiso usuarios:gestionar).
@ApiTags('usuarios')
@Controller('usuarios')
export class UsuariosController {}
