import { Module } from '@nestjs/common';
import { InmueblesController } from './inmuebles.controller.js';

@Module({
  controllers: [InmueblesController],
})
export class InmueblesModule {}
