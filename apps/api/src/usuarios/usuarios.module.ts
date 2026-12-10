import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { UsuariosController } from './usuarios.controller.js';
import { UsuariosService } from './usuarios.service.js';
import { MiSolicitudHogarController, SolicitudesHogarController, SolicitudesHogarService } from './solicitudes-hogar.js';

@Module({
  imports: [AuthModule],
  controllers: [UsuariosController, MiSolicitudHogarController, SolicitudesHogarController],
  providers: [UsuariosService, SolicitudesHogarService],
})
export class UsuariosModule {}
