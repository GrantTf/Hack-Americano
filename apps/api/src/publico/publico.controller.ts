import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

// Dueño: Gianca. /publico/* agregados, mínimo 5 inmuebles por grupo (Ley 1581).
@ApiTags('publico')
@Controller('publico')
export class PublicoController {}
