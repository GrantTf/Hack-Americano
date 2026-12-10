import { describe, expect, it, vi } from 'vitest';
import type { NotificacionesService } from '../notificaciones/notificaciones.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { AlertasService } from './alertas.service.js';

describe('AlertasService: la persona decide si la alerta sale', () => {
  it('con lluvia sobre el umbral propone la alerta y no envía nada', async () => {
    const notificarZona = vi.fn();
    const executeRaw = vi.fn().mockResolvedValue(1);
    const queryRaw = vi
      .fn()
      .mockResolvedValueOnce([{ id_zona: 'ZI-01', nombre_zona: 'San Isidro', tipo_amenaza: 'inundacion', umbral: 25, lluvia: 40 }])
      .mockResolvedValueOnce([]); // sin propuesta reciente
    const prisma = { $queryRaw: queryRaw, $executeRaw: executeRaw } as unknown as PrismaService;
    const servicio = new AlertasService(prisma, { notificarZona } as unknown as NotificacionesService);

    const r = await servicio.revisar();

    expect(r).toEqual({ alertadas: [], propuestas: ['ZI-01'] });
    expect(executeRaw).toHaveBeenCalledOnce();
    expect(notificarZona).not.toHaveBeenCalled();
  });

  it('no vuelve a enviar una alerta que ya se resolvió', async () => {
    const queryRaw = vi.fn().mockResolvedValue([
      { id_propuesta: 3, id_zona: 'ZI-01', nombre_zona: 'San Isidro', motivo: 'lluvia_sobre_umbral', titulo: 't', mensaje: 'm',
        lluvia_mm: 40, umbral_mm_h: 25, estado: 'enviada', id_notificacion: 9, creado_en: new Date(), resuelta_en: new Date() },
    ]);
    const notificarZona = vi.fn();
    const prisma = { $queryRaw: queryRaw } as unknown as PrismaService;
    const servicio = new AlertasService(prisma, { notificarZona } as unknown as NotificacionesService);

    await expect(servicio.enviarPropuesta(3, 1)).rejects.toThrow();
    expect(notificarZona).not.toHaveBeenCalled();
  });
});
