import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { InmueblesController } from './inmuebles.controller.js';
import { InmueblesService } from './inmuebles.service.js';

@Module({
  imports: [AuthModule],
  controllers: [InmueblesController],
  providers: [InmueblesService],
  exports: [InmueblesService],
})
export class InmueblesModule {}
