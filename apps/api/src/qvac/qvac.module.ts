import { Module } from '@nestjs/common';
import { QvacService } from './qvac.service.js';

/** Cliente de QVAC (IA local de la organización). Solo sugiere: las decisiones son del funcionario. */
@Module({
  providers: [QvacService],
  exports: [QvacService],
})
export class QvacModule {}
