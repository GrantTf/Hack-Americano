import { Module } from '@nestjs/common';
import { MapaController } from './mapa.controller.js';
import { MapaService } from './mapa.service.js';
import { QvacService } from './qvac.service.js';
import { ReportesController } from './reportes.controller.js';
import { ReportesService } from './reportes.service.js';
import { ZonasController } from './zonas.controller.js';

@Module({
  controllers: [MapaController, ZonasController, ReportesController],
  providers: [MapaService, QvacService, ReportesService],
  exports: [MapaService, QvacService, ReportesService],
})
export class MapaModule {}
