import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

// Dueño: Gianca. GET /inmuebles y /inmuebles/:id (permiso inmuebles:leer).
@ApiTags('inmuebles')
@Controller('inmuebles')
export class InmueblesController {}
