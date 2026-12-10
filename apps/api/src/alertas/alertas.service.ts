import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { invalido, noEncontrado } from '../comun/errores.js';
import { num, numONull } from '../comun/numeros.js';
import type { AlertaPropuesta } from '@territorio/shared';
import { NotificacionesService } from '../notificaciones/notificaciones.service.js';

export const MOTIVO_LLUVIA = 'lluvia_sobre_umbral';

type EstadoPropuesta = AlertaPropuesta['estado'];

interface FilaPropuesta {
  id_propuesta: number; id_zona: string; nombre_zona: string; motivo: string; titulo: string; mensaje: string;
  lluvia_mm: unknown; umbral_mm_h: unknown; estado: EstadoPropuesta; id_notificacion: number | null;
  creado_en: Date; resuelta_en: Date | null;
}

const aPropuesta = (f: FilaPropuesta): AlertaPropuesta => ({
  id_propuesta: Number(f.id_propuesta), id_zona: f.id_zona, nombre_zona: f.nombre_zona, motivo: f.motivo,
  titulo: f.titulo, mensaje: f.mensaje, lluvia_mm: numONull(f.lluvia_mm), umbral_mm_h: numONull(f.umbral_mm_h),
  estado: f.estado, id_notificacion: f.id_notificacion, creado_en: new Date(f.creado_en).toISOString(),
  resuelta_en: f.resuelta_en ? new Date(f.resuelta_en).toISOString() : null,
});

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
   * Propone una alerta para cada zona cuya lluvia de la última hora (máximo entre sus estaciones) supera su umbral.
   * NO envía nada: la alerta queda pendiente hasta que un admin o funcionario la apruebe (enviarPropuesta)
   * o la descarte. Máximo una propuesta por zona por hora, salvo `forzar` (lo usa /alertas/simular para la demo).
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

    const propuestas: string[] = [];
    for (const z of zonas) {
      if (!opciones.forzar) {
        const [reciente] = await this.prisma.$queryRaw<{ id: number }[]>`
          SELECT id_propuesta AS id FROM alertas_propuestas
          WHERE id_zona = ${z.id_zona} AND motivo = ${MOTIVO_LLUVIA}
            AND (estado = 'pendiente' OR creado_en > now() - interval '1 hour')
          LIMIT 1`;
        if (reciente) continue;
      }
      await this.prisma.$executeRaw`
        INSERT INTO alertas_propuestas (id_zona, motivo, titulo, mensaje, lluvia_mm, umbral_mm_h)
        VALUES (${z.id_zona}, ${MOTIVO_LLUVIA}, ${`Alerta por lluvia · ${z.nombre_zona}`},
          ${`Lluvia de ${num(z.lluvia)} mm en la última hora, sobre el umbral de ${num(z.umbral)} mm/h. ${CONSEJO[z.tipo_amenaza] ?? ''}`.trim()},
          ${num(z.lluvia)}, ${num(z.umbral)})`;
      propuestas.push(z.id_zona);
    }
    if (propuestas.length) this.log.log(`alertas propuestas (esperan aprobación): ${propuestas.join(', ')}`);
    // "alertadas" queda vacío: ninguna alerta sale sin que una persona la apruebe.
    return { alertadas: [] as string[], propuestas };
  }

  /** Alertas propuestas por el sistema, para que admin/funcionario decidan. */
  async listarPropuestas(estado: EstadoPropuesta | 'todas' = 'pendiente'): Promise<AlertaPropuesta[]> {
    const filtro = estado === 'todas' ? Prisma.empty : Prisma.sql`WHERE p.estado = ${estado}`;
    const filas = await this.prisma.$queryRaw<FilaPropuesta[]>`
      SELECT p.id_propuesta, p.id_zona, z.nombre_zona, p.motivo, p.titulo, p.mensaje, p.lluvia_mm, p.umbral_mm_h,
             p.estado, p.id_notificacion, p.creado_en, p.resuelta_en
      FROM alertas_propuestas p JOIN zonas_amenaza z ON z.id_zona = p.id_zona
      ${filtro}
      ORDER BY p.creado_en DESC
      LIMIT 100`;
    return filas.map(aPropuesta);
  }

  /** La persona aprueba: se envía el push a la zona (con el texto que haya corregido) y queda registrado. */
  async enviarPropuesta(id: number, idUsuario: number, cambios: { titulo?: string; mensaje?: string } = {}): Promise<AlertaPropuesta> {
    const p = await this.propuestaPendiente(id);
    const n = await this.notif.notificarZona(
      { id_zona: p.id_zona, titulo: cambios.titulo?.trim() || p.titulo, mensaje: cambios.mensaje?.trim() || p.mensaje },
      p.motivo,
      'alerta_lluvia',
    );
    await this.prisma.$executeRaw`
      UPDATE alertas_propuestas
      SET estado = 'enviada', id_notificacion = ${n.id_notificacion}, resuelta_por = ${idUsuario}, resuelta_en = now(),
          titulo = ${cambios.titulo?.trim() || p.titulo}, mensaje = ${cambios.mensaje?.trim() || p.mensaje}
      WHERE id_propuesta = ${id}`;
    return this.propuesta(id);
  }

  /** La persona decide no enviarla. */
  async descartarPropuesta(id: number, idUsuario: number): Promise<AlertaPropuesta> {
    await this.propuestaPendiente(id);
    await this.prisma.$executeRaw`
      UPDATE alertas_propuestas SET estado = 'descartada', resuelta_por = ${idUsuario}, resuelta_en = now()
      WHERE id_propuesta = ${id}`;
    return this.propuesta(id);
  }

  private async propuesta(id: number): Promise<AlertaPropuesta> {
    const [f] = await this.prisma.$queryRaw<FilaPropuesta[]>`
      SELECT p.id_propuesta, p.id_zona, z.nombre_zona, p.motivo, p.titulo, p.mensaje, p.lluvia_mm, p.umbral_mm_h,
             p.estado, p.id_notificacion, p.creado_en, p.resuelta_en
      FROM alertas_propuestas p JOIN zonas_amenaza z ON z.id_zona = p.id_zona
      WHERE p.id_propuesta = ${id}`;
    if (!f) throw noEncontrado('Alerta propuesta no encontrada');
    return aPropuesta(f);
  }

  private async propuestaPendiente(id: number): Promise<AlertaPropuesta> {
    const p = await this.propuesta(id);
    if (p.estado !== 'pendiente') throw invalido(`Esta alerta ya fue ${p.estado}`);
    return p;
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
    const r = umbral !== null && lluviaMm > umbral
      ? await this.revisar({ soloZona: idZona, forzar: true })
      : { alertadas: [] as string[], propuestas: [] as string[] };
    return { ...r, umbral_lluvia_mm_h: umbral, lluvia_mm: lluviaMm };
  }
}
