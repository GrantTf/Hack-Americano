import { BadRequestException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { MapaService } from './mapa.service.js';

function crearServicioMock(queryRawMock = vi.fn()) {
  const prismaMock = { $queryRaw: queryRawMock } as unknown as PrismaService;
  return { service: new MapaService(prismaMock), queryRawMock };
}

describe('MapaService', () => {
  it('obtenerMapaZonas devuelve las 35 features reales del GeoJSON de respaldo cuando PostGIS está vacío', async () => {
    const { service } = crearServicioMock(vi.fn().mockResolvedValue([]));
    const fc = await service.obtenerMapaZonas();

    expect(fc.type).toBe('FeatureCollection');
    expect(fc.features.length).toBe(35);
    const cauces = fc.features.filter((f) => f.properties.elemento === 'cauce');
    const zonas = fc.features.filter((f) => f.properties.elemento === 'zona');
    expect(cauces.length).toBe(7);
    expect(zonas.length).toBe(28);
  });

  it('obtenerMapaInmuebles valida bbox y rechaza formatos inválidos con BadRequestException', async () => {
    const { service } = crearServicioMock();
    await expect(service.obtenerMapaInmuebles({ bbox: 'invalido' })).rejects.toThrow(
      BadRequestException,
    );
    await expect(
      service.obtenerMapaInmuebles({ bbox: '-74.0,11.0,-74.5,10.5' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('obtenerMapaInmuebles rechaza niveles de riesgo inválidos', async () => {
    const { service } = crearServicioMock();
    await expect(service.obtenerMapaInmuebles({ nivel: 'extremo' })).rejects.toThrow(
      BadRequestException,
    );
  });

  it('obtenerMapaInmuebles mapea FeatureCollection GeoJSON desde PostGIS', async () => {
    const { service } = crearServicioMock(
      vi.fn().mockResolvedValue([
        {
          id_inmueble: 'INM-00001',
          puntaje: '87.50',
          nivel: 'critico',
          tipo_amenaza: 'inundacion',
          id_zona: 'ZI-01',
          alerta_construccion_nueva: false,
          geometry: { type: 'Point', coordinates: [-74.81, 10.99] },
        },
      ]),
    );

    const res = await service.obtenerMapaInmuebles({
      zona: 'ZI-01',
      nivel: 'critico,alto',
      bbox: '-74.90,10.90,-74.70,11.10',
    });

    expect(res.type).toBe('FeatureCollection');
    expect(res.features).toHaveLength(1);
    expect(res.features[0].properties.puntaje).toBe(87.5);
    expect(res.features[0].properties.nivel).toBe('critico');
  });

  it('obtenerMapaPublico devuelve solo polígonos agregados sin puntos individuales', async () => {
    const { service } = crearServicioMock(
      vi.fn().mockResolvedValue([
        {
          id_zona: 'ZI-01',
          nombre_zona: 'Zona Norte',
          tipo_amenaza: 'inundacion',
          nivel_amenaza: 'alta',
          inmuebles: 45,
          puntaje_promedio: '68.40',
          bajo: 5,
          medio: 10,
          alto: 20,
          critico: 10,
          geometry: { type: 'Polygon', coordinates: [[[-74.8, 10.9], [-74.7, 10.9], [-74.7, 11.0], [-74.8, 10.9]]] },
        },
      ]),
    );

    const res = await service.obtenerMapaPublico();
    expect(res.features).toHaveLength(1);
    expect(res.features[0].properties.inmuebles).toBe(45);
    expect(res.features[0].properties.nivel_predominante).toBe('alto');
    expect((res.features[0].properties as Record<string, unknown>).id_inmueble).toBeUndefined();
  });

  it('obtenerZona lanza NotFoundException cuando la zona no existe', async () => {
    const { service } = crearServicioMock(vi.fn().mockResolvedValue([]));
    await expect(service.obtenerZona('ZZ-99')).rejects.toThrow(NotFoundException);
  });
});
