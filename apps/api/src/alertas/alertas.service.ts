import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { invalido, noEncontrado } from '../comun/errores.js';
import { num } from '../comun/numeros.js';
import { NotificacionesService } from '../notificaciones/notificaciones.service.js';

export const MOTIVO_LLUVIA = 'lluvia_sobre_umbral';

interface ZonaLluvia { id_zona: string; nombre_zona: string; tipo_amenaza: string; umbral: unknown; lluvia: unknown }

const CONSEJO: Record<string, string> = {
  inundacion: 'Aléjate del cauce y no cruces calles inundadas.',
  deslizamiento: 'Si ves grietas o movimiento del terreno, sal de la vivienda.',
  incendio_forestal: 'Aléjate de la vegetación y sigue las indicaciones de las autoridades.',
};

@Injectable()
export class AlertasService {
  private readonly log = new Logger('Alertas');

  constructor(private readonly prisma: PrismaService, private readonly notif: NotificacionesService) {}

  /**
   * Alerta cada zona cuya lluvia de la última hora (máximo entre sus estaciones) supera su umbral.
   * Máximo una alerta por zona por hora, salvo `forzar` (lo usa /alertas/simular para la demo).
   */
  async revisar(opciones: { soloZona?: string; forzar?: boolean } = {}) {
    const filtro = opciones.soloZona ? Prisma.sql`AND z.id_zona = ${opciones.soloZona}` : Prisma.empty;
    const zonas = await this.prisma.$queryRaw<ZonaLluvia[]>`
      SELECT z.id_zona, z.nombre_zona, z.tipo_amenaza, z.umbral_lluvia_mm_h AS umbral, max(l.lluvia_mm) AS lluvia
      FROM zonas_amenaza z
      JOIN estaciones_lluvia e ON z.id_zona = ANY (e.zonas_cubiertas)
      JOIN lecturas_lluvia l ON l.id_estacion = e.id_estacion
        AND l.fecha_hora > (now() AT TIME ZONE 'America/Bogota') - interval '1 hour'
      WHERE z.umbral_lluvia_mm_h IS NOT NULL ${filtro}
      GROUP BY z.id_zona
      HAVING max(l.lluvia_mm) > z.umbral_lluvia_mm_h`;

    const alertadas: string[] = [];
    for (const z of zonas) {
      if (!opciones.forzar) {
        const reciente = await this.prisma.notificaciones.findFirst({
          where: { id_zona: z.id_zona, motivo: MOTIVO_LLUVIA, creado_en: { gt: new Date(Date.now() - 3600_000) } },
          select: { id_notificacion: true },
        });
        if (reciente) continue;
      }
      await this.notif.notificarZona(
        {
          id_zona: z.id_zona,
          titulo: `Alerta por lluvia · ${z.nombre_zona}`,
          mensaje: `Lluvia de ${num(z.lluvia)} mm en la última hora, sobre el umbral de ${num(z.umbral)} mm/h. ${CONSEJO[z.tipo_amenaza] ?? ''}`.trim(),
        },
        MOTIVO_LLUVIA,
        'alerta_lluvia',
      );
      alertadas.push(z.id_zona);
    }
    if (alertadas.length) this.log.log(`alertadas: ${alertadas.join(', ')}`);
    return { alertadas };
  }

  /** Inserta una lectura falsa en una estación de la zona y revisa solo esa zona. */
  async simular(idZona: string, lluviaMm: number) {
    const zona = await this.prisma.zonas_amenaza.findUnique({ where: { id_zona: idZona } });
    if (!zona) throw noEncontrado('Zona no encontrada');
    const estacion = await this.prisma.estaciones_lluvia.findFirst({ where: { zonas_cubiertas: { has: idZona } }, select: { id_estacion: true } });
    if (!estacion) throw invalido('Ninguna estación de lluvia cubre esa zona');
    await this.prisma.$executeRaw`
      INSERT INTO lecturas_lluvia (id_estacion, fecha_hora, lluvia_mm)
      VALUES (${estacion.id_estacion}, now() AT TIME ZONE 'America/Bogota', ${lluviaMm})
      ON CONFLICT (id_estacion, fecha_hora) DO UPDATE SET lluvia_mm = EXCLUDED.lluvia_mm`;
    const umbral = zona.umbral_lluvia_mm_h === null ? null : Number(zona.umbral_lluvia_mm_h);
    // Se decide con la lluvia simulada (no con el máximo de la hora), para que la demo sea predecible.
    const r = umbral !== null && lluviaMm > umbral ? await this.revisar({ soloZona: idZona, forzar: true }) : { alertadas: [] as string[] };
    return { ...r, umbral_lluvia_mm_h: umbral, lluvia_mm: lluviaMm };
  }
}
