import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './auth.controller.js';
import { JwtStrategy } from './jwt.strategy.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { PermisosGuard } from './permisos.guard.js';
import { AuthService } from './auth.service.js';
import { CodigosService } from './codigos.service.js';
import { secretoJwt } from './secreto.js';

@Module({
  imports: [
    PassportModule,
    JwtModule.registerAsync({
      useFactory: () => ({ secret: secretoJwt(), signOptions: { expiresIn: '8h' } }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, CodigosService, JwtStrategy, JwtAuthGuard, PermisosGuard],
  exports: [JwtModule, JwtAuthGuard, PermisosGuard],
})
export class AuthModule {}
