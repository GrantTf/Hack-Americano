import { BadRequestException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { QvacService } from '../qvac/qvac.service.js';
import { ReportesService } from './reportes.service.js';

describe('ReportesService + QvacService', () => {
  it('rechaza foto_data_url que no sea una imagen válida', async () => {
    const prismaMock = {
      $executeRawUnsafe: vi.fn().mockResolvedValue(0),
      $queryRaw: vi.fn(),
    } as unknown as PrismaService;
    const qvacMock = { analizarReporte: vi.fn() } as unknown as QvacService;
    const service = new ReportesService(prismaMock, qvacMock);

    await expect(
      service.crearReporte({
        tipo_evento: 'inundacion',
        descripcion: 'Arroyo desbordado en vía principal',
        lat: 10.99,
        lon: -74.8,
        foto_data_url: 'javascript:alert(1)',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('almacena reporte con coordenadas GPS, zona PostGIS, celda H3 y triaje QVAC', async () => {
    const queryRaw = vi
      .fn()
      .mockResolvedValueOnce([
        {
          id_zona: 'ZI-01',
          nombre_zona: 'Zona Norte',
          nivel_amenaza: 'alta',
          celda_h3: '8866220591fffff',
          inmuebles_cercanos: 18,
        },
      ])
      .mockResolvedValueOnce([
        {
          id_reporte: 7,
          tipo_evento: 'deslizamiento',
          descripcion: 'Grietas y caída de talud detrás del parque',
          lat: 10.985,
          lon: -74.812,
          precision_gps_m: 9,
          id_zona: 'ZI-01',
          nombre_zona: null,
          celda_h3: '8866220591fffff',
          foto_data_url: 'data:image/jpeg;base64,/9j/4AAQ',
          foto_capturada_en: '2026-12-10T04:00:00.000Z',
          reportado_por: 'Ciudadano',
          estado: 'pendiente',
          severidad_ia: 'alto',
          analisis_ia: 'Riesgo alto por deslizamiento en zona de amenaza alta.',
          creado_en: '2026-12-10T04:00:01.000Z',
        },
      ]);

    const prismaMock = {
      $executeRawUnsafe: vi.fn().mockResolvedValue(0),
      $queryRaw: queryRaw,
    } as unknown as PrismaService;

    const analizarReporte = vi.fn().mockResolvedValue({
      severidad: 'alto',
      analisis: 'Riesgo alto por deslizamiento en zona de amenaza alta.',
      modelo: 'qwen4-mtp',
    });
    const qvacMock = { analizarReporte } as unknown as QvacService;

    const service = new ReportesService(prismaMock, qvacMock);
    const creado = await service.crearReporte({
      tipo_evento: 'deslizamiento',
      descripcion: 'Grietas y caída de talud detrás del parque',
      lat: 10.985,
      lon: -74.812,
      precision_gps_m: 9,
      foto_data_url: 'data:image/jpeg;base64,/9j/4AAQ',
    });

    expect(creado.id_reporte).toBe(7);
    expect(creado.id_zona).toBe('ZI-01');
    expect(creado.nombre_zona).toBe('Zona Norte');
    expect(creado.celda_h3).toBe('8866220591fffff');
    expect(creado.severidad_ia).toBe('alto');
    expect(analizarReporte).toHaveBeenCalledOnce();
  });
});
