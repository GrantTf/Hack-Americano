import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthController } from './auth.controller.js';
import { JwtStrategy } from './jwt.strategy.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { PermisosGuard } from './permisos.guard.js';
import { AuthService } from './auth.service.js';
import { secretoJwt } from './secreto.js';
import { LimiteIntentosGuard } from './limite-intentos.guard.js';

@Module({
  imports: [
    PassportModule,
    // Límite por IP: lo aplican solo login y registro con @Throttle + LimiteIntentosGuard.
    ThrottlerModule.forRoot([{ name: 'auth', ttl: 60_000, limit: 10 }]),
    JwtModule.registerAsync({
      useFactory: () => ({ secret: secretoJwt(), signOptions: { expiresIn: '8h' } }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, JwtAuthGuard, PermisosGuard, LimiteIntentosGuard],
  exports: [JwtModule, JwtAuthGuard, PermisosGuard],
})
export class AuthModule {}
