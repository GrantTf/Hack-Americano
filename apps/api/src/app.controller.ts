import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import * as R from './comun/respuestas.js';

@ApiTags('salud')
@Controller()
export class AppController {
  @Get('salud')
  @ApiOkResponse({ type: R.Salud })
  salud() {
    return { ok: true };
  }
}
