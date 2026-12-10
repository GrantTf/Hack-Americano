// ARCHIVO CALIENTE · solo Gianca. Ya importa los 8 módulos: nadie más necesita tocarlo.
import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './auth/auth.module.js';
import { UsuariosModule } from './usuarios/usuarios.module.js';
import { InmueblesModule } from './inmuebles/inmuebles.module.js';
import { PlanesModule } from './planes/planes.module.js';
import { PublicoModule } from './publico/publico.module.js';
import { NotificacionesModule } from './notificaciones/notificaciones.module.js';
import { AlertasModule } from './alertas/alertas.module.js';
import { MapaModule } from './mapa/mapa.module.js';
import { ReportesModule } from './reportes/reportes.module.js';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    UsuariosModule,
    InmueblesModule,
    PlanesModule,
    PublicoModule,
    NotificacionesModule,
    AlertasModule,
    MapaModule,
    ReportesModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
