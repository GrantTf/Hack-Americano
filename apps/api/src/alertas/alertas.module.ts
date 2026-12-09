import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { NotificacionesModule } from '../notificaciones/notificaciones.module.js';
import { AlertasController } from './alertas.controller.js';
import { AlertasService } from './alertas.service.js';

@Module({
  imports: [AuthModule, NotificacionesModule],
  controllers: [AlertasController],
  providers: [AlertasService],
})
export class AlertasModule {}
