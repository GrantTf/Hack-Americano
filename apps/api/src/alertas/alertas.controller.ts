import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

// Dueño: Gianca. /alertas/revisar-lluvia (cron) y /alertas/simular.
@ApiTags('alertas')
@Controller('alertas')
export class AlertasController {}
