import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

// Dueño: Gianca. GET/PUT /planes/:id_zona.
@ApiTags('planes')
@Controller('planes')
export class PlanesController {}
