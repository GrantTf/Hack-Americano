import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

// Dueño: Gianca. /dispositivos y /notificaciones (FCM con firebase-admin).
@ApiTags('notificaciones')
@Controller()
export class NotificacionesController {}
