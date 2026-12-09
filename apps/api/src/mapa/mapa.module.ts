import { Module } from '@nestjs/common';
import { MapaController } from './mapa.controller.js';

@Module({
  controllers: [MapaController],
})
export class MapaModule {}
