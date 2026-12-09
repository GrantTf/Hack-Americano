import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { FirebaseService } from './firebase.service.js';
import { NotificacionesController } from './notificaciones.controller.js';
import { NotificacionesService } from './notificaciones.service.js';
import { WhatsappService } from './whatsapp.service.js';

@Module({
  imports: [AuthModule],
  controllers: [NotificacionesController],
  providers: [NotificacionesService, FirebaseService, WhatsappService],
  exports: [NotificacionesService, FirebaseService],
})
export class NotificacionesModule {}
