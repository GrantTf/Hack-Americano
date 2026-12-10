import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { QvacModule } from '../qvac/qvac.module.js';
import { PlanesController } from './planes.controller.js';
import { PlanesService } from './planes.service.js';

@Module({
  imports: [AuthModule, QvacModule],
  controllers: [PlanesController],
  providers: [PlanesService],
})
export class PlanesModule {}
