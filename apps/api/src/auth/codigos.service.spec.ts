import { HttpException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { describe, expect, it, vi } from 'vitest';
import { CodigosService } from './codigos.service.js';

const jwt = new JwtService({ secret: 'prueba' });

function servicio(fila: { codigo_hash: string; intentos: number; vence_en: Date } | undefined) {
  const prisma = {
    $executeRawUnsafe: vi.fn().mockResolvedValue(0),
    $executeRaw: vi.fn().mockResolvedValue(1),
    $queryRaw: vi.fn().mockResolvedValue(fila ? [fila] : []),
    usuarios: { findUnique: vi.fn() },
  };
  return { s: new CodigosService(prisma as never, jwt), prisma };
}

describe('CodigosService', () => {
  it('acepta el código correcto y da un permiso que solo sirve para su propósito', async () => {
    const { s } = servicio(undefined);
    const hash = (s as unknown as { hash: (e: string, c: string) => string }).hash('ana@demo.co', '123456');
    const { s: s2, prisma } = servicio({ codigo_hash: hash, intentos: 0, vence_en: new Date(Date.now() + 60_000) });
    const { token_verificacion } = await s2.verificar('Ana@Demo.co ', 'registro', '123456');
    expect(s2.leerPermiso(token_verificacion, 'registro')).toBe('ana@demo.co');
    expect(() => s2.leerPermiso(token_verificacion, 'recuperar')).toThrow();
    expect(prisma.$executeRaw).toHaveBeenCalled(); // borra el código usado
  });

  it('rechaza un código incorrecto, uno vencido y tras 5 intentos', async () => {
    const futuro = new Date(Date.now() + 60_000);
    const mensaje = (p: Promise<unknown>) =>
      p.then(() => '', (e: HttpException) => JSON.stringify(e.getResponse()));
    expect(await mensaje(servicio({ codigo_hash: 'ab'.repeat(32), intentos: 0, vence_en: futuro }).s.verificar('a@b.co', 'registro', '000000'))).toContain('no es correcto');
    expect(await mensaje(servicio({ codigo_hash: 'ab'.repeat(32), intentos: 0, vence_en: new Date(0) }).s.verificar('a@b.co', 'registro', '000000'))).toContain('venció');
    expect(await mensaje(servicio({ codigo_hash: 'ab'.repeat(32), intentos: 5, vence_en: futuro }).s.verificar('a@b.co', 'registro', '000000'))).toContain('Demasiados');
  });

  it('sin SMTP configurado avisa en vez de fallar en silencio', async () => {
    delete process.env.SMTP_USER;
    const { s, prisma } = servicio(undefined);
    prisma.usuarios.findUnique.mockResolvedValue(null);
    const r = await s.enviar('nuevo@demo.co', 'registro').then(() => '', (e: HttpException) => JSON.stringify(e.getResponse()));
    expect(r).toContain('no está configurado');
  });
});
