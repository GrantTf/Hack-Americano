import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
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

  it('obtenerMapaHexagonos (anónimo, res=8) agrupa celdas con <5 inmuebles en otros (Ley 1581)', async () => {
    const poly = {
      type: 'Polygon',
      coordinates: [[[-74.81, 10.99], [-74.8, 10.99], [-74.8, 11.0], [-74.81, 10.99]]],
    };
    const { service } = crearServicioMock(
      vi.fn().mockResolvedValue([
        {
          celda: '8866220591fffff',
          resolucion: 8,
          inmuebles: 12,
          puntaje_promedio: '72.50',
          personas_expuestas: 48,
          eventos_historicos: 3,
          bajo: 1,
          medio: 3,
          alto: 6,
          critico: 2,
          geometry: poly,
        },
        {
          celda: '8866220593fffff',
          resolucion: 8,
          inmuebles: 3,
          puntaje_promedio: '85.00',
          personas_expuestas: 11,
          eventos_historicos: 1,
          bajo: 0,
          medio: 0,
          alto: 1,
          critico: 2,
          geometry: poly,
        },
      ]),
    );

    const res = await service.obtenerMapaHexagonos(8, undefined);
    expect(res.features).toHaveLength(1);
    expect(res.features[0].properties.celda).toBe('8866220591fffff');
    expect(res.features[0].properties.nivel_predominante).toBe('alto');
    expect(res.otros).toEqual({
      celdas: 1,
      inmuebles: 3,
      puntaje_promedio: 85,
      personas_expuestas: 11,
      eventos_historicos: 1,
      nivel_predominante: 'critico',
    });
  });

  it('obtenerMapaHexagonos bloquea res=9 sin token (401) y para ciudadano (403), y lo permite para funcionario', async () => {
    const poly = {
      type: 'Polygon',
      coordinates: [[[-74.81, 10.99], [-74.8, 10.99], [-74.8, 11.0], [-74.81, 10.99]]],
    };
    const { service } = crearServicioMock(
      vi.fn().mockResolvedValue([
        {
          celda: '89662205913ffff',
          resolucion: 9,
          inmuebles: 2,
          puntaje_promedio: '90.00',
          personas_expuestas: 7,
          eventos_historicos: 1,
          bajo: 0,
          medio: 0,
          alto: 0,
          critico: 2,
          geometry: poly,
        },
      ]),
    );

    await expect(service.obtenerMapaHexagonos(9, undefined)).rejects.toThrow(UnauthorizedException);
    await expect(
      service.obtenerMapaHexagonos(9, { sub: 5, rol: 'ciudadano' }),
    ).rejects.toThrow(ForbiddenException);

    const resFunc = await service.obtenerMapaHexagonos(9, { sub: 2, rol: 'funcionario' });
    expect(resFunc.features).toHaveLength(1);
    expect(resFunc.features[0].properties.inmuebles).toBe(2);
    expect(resFunc.otros).toBeNull();
  });

  it('obtenerHexagonoVecinos valida formato H3 y k, y devuelve disco con es_centro', async () => {
    const poly = {
      type: 'Polygon',
      coordinates: [[[-74.81, 10.99], [-74.8, 10.99], [-74.8, 11.0], [-74.81, 10.99]]],
    };
    const { service } = crearServicioMock(
      vi.fn().mockResolvedValue([
        {
          celda: '8866220591fffff',
          resolucion: 8,
          inmuebles: 10,
          puntaje_promedio: '65.00',
          personas_expuestas: 32,
          eventos_historicos: 2,
          bajo: 2,
          medio: 2,
          alto: 5,
          critico: 1,
          es_centro: true,
          geometry: poly,
        },
      ]),
    );

    await expect(service.obtenerHexagonoVecinos('no-h3', 1)).rejects.toThrow(BadRequestException);
    await expect(service.obtenerHexagonoVecinos('8866220591fffff', 5)).rejects.toThrow(
      BadRequestException,
    );

    const res = await service.obtenerHexagonoVecinos('8866220591fffff', 1, {
      sub: 2,
      rol: 'funcionario',
    });
    expect(res.features).toHaveLength(1);
    expect(res.features[0].properties.es_centro).toBe(true);
  });

  it('obtenerHexagonoVecinos asigna nivel_predominante "bajo" cuando una celda tiene 0 inmuebles', async () => {
    const poly = {
      type: 'Polygon',
      coordinates: [[[-74.81, 10.99], [-74.8, 10.99], [-74.8, 11.0], [-74.81, 10.99]]],
    };
    const { service } = crearServicioMock(
      vi.fn().mockResolvedValue([
        {
          celda: '8866220599fffff',
          resolucion: 8,
          inmuebles: 0,
          puntaje_promedio: 0,
          personas_expuestas: 0,
          eventos_historicos: 0,
          bajo: 0,
          medio: 0,
          alto: 0,
          critico: 0,
          es_centro: false,
          geometry: poly,
        },
      ]),
    );

    const res = await service.obtenerHexagonoVecinos('8866220591fffff', 1, {
      sub: 2,
      rol: 'funcionario',
    });
    expect(res.features).toHaveLength(1);
    expect(res.features[0].properties.inmuebles).toBe(0);
    expect(res.features[0].properties.nivel_predominante).toBe('bajo');
  });

  it('obtenerHexagonoVecinos aplica la regla de resolución: res 9 solo funcionario, otras resoluciones 400', async () => {
    const { service } = crearServicioMock(vi.fn().mockResolvedValue([]));

    // res 9 sin sesión → 401, ciudadano → 403, funcionario → OK
    await expect(service.obtenerHexagonoVecinos('89662205913ffff', 1)).rejects.toThrow(UnauthorizedException);
    await expect(
      service.obtenerHexagonoVecinos('89662205913ffff', 1, { sub: 5, rol: 'ciudadano' }),
    ).rejects.toThrow(ForbiddenException);
    await expect(
      service.obtenerHexagonoVecinos('89662205913ffff', 1, { sub: 2, rol: 'funcionario' }),
    ).resolves.toBeDefined();

    // res 10 (8a…) y res 15 (8f…) no se aceptan ni para funcionario
    await expect(service.obtenerHexagonoVecinos('8a662205913ffff', 1)).rejects.toThrow(BadRequestException);
    await expect(
      service.obtenerHexagonoVecinos('8f662205913ffff', 1, { sub: 2, rol: 'funcionario' }),
    ).rejects.toThrow(BadRequestException);
  });
});
