import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { describe, expect, it, vi, afterAll, beforeAll } from 'vitest';
import { AuthModule } from './auth.module.js';
import { AuthService } from './auth.service.js';
import { CodigosService } from './codigos.service.js';
import { FiltroErrores } from '../comun/filtro-errores.js';

describe('Límite de intentos en /auth/login y /auth/registro', () => {
  let app: INestApplication;
  const login = vi.fn().mockResolvedValue({ token: 't', usuario: {} });

  beforeAll(async () => {
    const mod = await Test.createTestingModule({ imports: [AuthModule] })
      .overrideProvider(CodigosService)
      .useValue({})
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

  it('permite 10 intentos en 15 min por IP + correo y el 11.º responde 429 con el formato del contrato', async () => {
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

describe('Límite de registro', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const mod = await Test.createTestingModule({ imports: [AuthModule] })
      .overrideProvider(CodigosService)
      .useValue({})
      .overrideProvider(AuthService)
      .useValue({ login: vi.fn(), registro: vi.fn().mockResolvedValue({ token: 't', usuario: {} }) })
      .compile();
    app = mod.createNestApplication();
    app.useGlobalFilters(new FiltroErrores());
    await app.init();
  });
  afterAll(() => app.close());

  it('permite 5 registros por hora con el mismo correo e IP, el 6.º da 429 con Retry-After', async () => {
    const reg = () =>
      request(app.getHttpServer())
        .post('/auth/registro')
        .set('x-real-ip', '3.3.3.3')
        .send({ email: 'nuevo@b.co', password: 'Segura123!', nombre: 'Ana' });
    for (let i = 0; i < 5; i++) expect((await reg()).status).not.toBe(429);
    const r = await reg();
    expect(r.status).toBe(429);
    expect(Number(r.headers['retry-after'])).toBeGreaterThan(0);
  });
});
