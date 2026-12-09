import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { describe, expect, it, vi, afterAll, beforeAll } from 'vitest';
import { AuthModule } from './auth.module.js';
import { AuthService } from './auth.service.js';
import { FiltroErrores } from '../comun/filtro-errores.js';

describe('Límite de intentos en /auth/login y /auth/registro', () => {
  let app: INestApplication;
  const login = vi.fn().mockResolvedValue({ token: 't', usuario: {} });

  beforeAll(async () => {
    const mod = await Test.createTestingModule({ imports: [AuthModule] })
      .overrideProvider(AuthService)
      .useValue({ login, registro: vi.fn().mockResolvedValue({ token: 't', usuario: {} }) })
      .compile();
    app = mod.createNestApplication();
    app.useGlobalFilters(new FiltroErrores());
    await app.init();
  });
  afterAll(() => app.close());

  const intento = (ip: string, email = 'a@b.co') =>
    request(app.getHttpServer())
      .post('/auth/login')
      .set('x-forwarded-for', `${ip}, 10.0.0.1`)
      .send({ email, password: 'x' });

  it('permite 10 intentos por minuto por IP y el 11.º responde 429 con el formato del contrato', async () => {
    for (let i = 0; i < 10; i++) expect((await intento('1.1.1.1')).status).toBe(200);
    const bloqueado = await intento('1.1.1.1');
    expect(bloqueado.status).toBe(429);
    expect(bloqueado.body).toEqual({ error: expect.stringContaining('Demasiados intentos'), codigo: 'INVALIDO' });
  });

  it('cuenta por IP real del cliente: otra IP no queda bloqueada', async () => {
    expect((await intento('2.2.2.2')).status).toBe(200);
  });

  it('desde la misma IP (p. ej. el servidor de la web) otro correo no queda bloqueado', async () => {
    expect((await intento('1.1.1.1', 'otra@b.co')).status).toBe(200);
  });
});
