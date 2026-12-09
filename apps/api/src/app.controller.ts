import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('salud')
@Controller()
export class AppController {
  @Get('salud')
  salud() {
    return { ok: true };
  }
}
