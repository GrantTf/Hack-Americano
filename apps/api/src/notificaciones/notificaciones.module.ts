import { Module } from '@nestjs/common';
import { NotificacionesController } from './notificaciones.controller.js';

@Module({
  controllers: [NotificacionesController],
})
export class NotificacionesModule {}
