import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { MapaModule } from '../mapa/mapa.module.js';
import { PlanesController } from './planes.controller.js';
import { PlanesService } from './planes.service.js';

@Module({
  imports: [AuthModule, MapaModule],
  controllers: [PlanesController],
  providers: [PlanesService],
})
export class PlanesModule {}
