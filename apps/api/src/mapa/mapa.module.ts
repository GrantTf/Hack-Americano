import { Module } from '@nestjs/common';
import { MapaController } from './mapa.controller.js';
import { MapaService } from './mapa.service.js';
import { ZonasController } from './zonas.controller.js';

@Module({
  controllers: [MapaController, ZonasController],
  providers: [MapaService],
  exports: [MapaService],
})
export class MapaModule {}
