import { Injectable } from '@nestjs/common';
import type { Explicacion, InmuebleDetalle, InmuebleResumen, Nivel, Pagina, TipoAmenaza } from '@territorio/shared';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { noEncontrado } from '../comun/errores.js';
import { num } from '../comun/numeros.js';
import type { FiltrosInmueblesDto } from './dto.js';

interface FilaResumen {
  id_inmueble: string; barrio: string; id_zona: string; tipo_amenaza: string; lat: number; lon: number;
  puntaje: unknown; nivel: string; num_personas: number | null; alerta_construccion_nueva: boolean;
}

const COLUMNAS_RESUMEN = Prisma.sql`
  i.id_inmueble, i.barrio, i.id_zona, i.tipo_amenaza,
  ST_Y(i.geom) AS lat, ST_X(i.geom) AS lon,
  p.puntaje, p.nivel, i.num_personas, p.alerta_construccion_nueva`;

function aResumen(f: FilaResumen): InmuebleResumen {
  return {
    id_inmueble: f.id_inmueble, barrio: f.barrio, id_zona: f.id_zona, tipo_amenaza: f.tipo_amenaza as TipoAmenaza,
    lat: num(f.lat), lon: num(f.lon), puntaje: num(f.puntaje), nivel: f.nivel as Nivel,
    num_personas: num(f.num_personas), alerta_construccion_nueva: f.alerta_construccion_nueva,
  };
}

/** WHERE compartido por /inmuebles y (si Sergio quiere) /mapa/inmuebles. Solo inmuebles con puntaje. */
export function filtrosSql(f: Omit<FiltrosInmueblesDto, 'pagina' | 'por_pagina'>): Prisma.Sql {
  const c: Prisma.Sql[] = [Prisma.sql`TRUE`];
  if (f.zona) c.push(Prisma.sql`i.id_zona = ${f.zona}`);
  if (f.barrio) c.push(Prisma.sql`lower(i.barrio) = lower(${f.barrio})`);
  if (f.tipo_amenaza) c.push(Prisma.sql`i.tipo_amenaza = ${f.tipo_amenaza}`);
  if (f.nivel?.length) c.push(Prisma.sql`p.nivel IN (${Prisma.join(f.nivel)})`);
  if (f.puntaje_min !== undefined) c.push(Prisma.sql`p.puntaje >= ${f.puntaje_min}`);
  if (f.construccion_nueva) c.push(Prisma.sql`p.alerta_construccion_nueva`);
  return Prisma.join(c, ' AND ');
}

@Injectable()
export class InmueblesService {
  constructor(private readonly prisma: PrismaService) {}

  async listar(f: FiltrosInmueblesDto): Promise<Pagina<InmuebleResumen>> {
    const donde = filtrosSql(f);
    const desde = (f.pagina - 1) * f.por_pagina;
    const [filas, [{ total }]] = await Promise.all([
      this.prisma.$queryRaw<FilaResumen[]>`
        SELECT ${COLUMNAS_RESUMEN}
        FROM inmuebles i JOIN puntajes_riesgo p USING (id_inmueble)
        WHERE ${donde}
        ORDER BY p.puntaje DESC, (p.factores->>'social')::numeric DESC NULLS LAST, i.id_inmueble
        LIMIT ${f.por_pagina} OFFSET ${desde}`,
      this.prisma.$queryRaw<{ total: bigint }[]>`
        SELECT count(*) AS total FROM inmuebles i JOIN puntajes_riesgo p USING (id_inmueble) WHERE ${donde}`,
    ]);
    return { datos: filas.map(aResumen), total: num(total), pagina: f.pagina, por_pagina: f.por_pagina };
  }

  async detalle(id: string): Promise<InmuebleDetalle> {
    const [fila] = await this.prisma.$queryRaw<(FilaResumen & {
      direccion_aprox: string | null; material_predominante: string | null; estado_estructural: string | null;
      tipo_ocupacion: string | null; anio_construccion_aprox: number | null; factores: Explicacion;
    })[]>`
      SELECT ${COLUMNAS_RESUMEN}, i.direccion_aprox, i.material_predominante, i.estado_estructural,
             i.tipo_ocupacion, i.anio_construccion_aprox, p.factores
      FROM inmuebles i JOIN puntajes_riesgo p USING (id_inmueble)
      WHERE i.id_inmueble = ${id}`;
    if (!fila) throw noEncontrado('Inmueble no encontrado o sin puntaje');

    // Sin teléfono ni datos del jefe de hogar: solo lo que pide el contrato.
    const hogares = await this.prisma.hogares.findMany({
      where: { id_inmueble: id },
      select: { id_hogar: true, num_personas: true, acepta_notificaciones: true, canal_contacto_preferido: true },
      orderBy: { id_hogar: 'asc' },
    });

    return {
      ...aResumen(fila),
      direccion_aprox: fila.direccion_aprox ?? '',
      material_predominante: fila.material_predominante,
      estado_estructural: fila.estado_estructural,
      tipo_ocupacion: fila.tipo_ocupacion ?? '',
      anio_construccion_aprox: num(fila.anio_construccion_aprox),
      explicacion: fila.factores,
      hogares: hogares.map((h) => ({
        id_hogar: h.id_hogar, num_personas: num(h.num_personas),
        acepta_notificaciones: h.acepta_notificaciones, canal_contacto_preferido: h.canal_contacto_preferido ?? '',
      })),
    };
  }
}
