import type { Nivel, TipoAmenaza, Zona } from '@territorio/shared';
import { Prisma } from '../generated/prisma/client.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { num, numONull } from './numeros.js';

export const NIVELES: Nivel[] = ['bajo', 'medio', 'alto', 'critico'];
export const porNivelVacio = (): Record<Nivel, number> => ({ bajo: 0, medio: 0, alto: 0, critico: 0 });

interface FilaZona {
  id_zona: string; nombre_zona: string; tipo_amenaza: string; umbral_lluvia_mm_h: unknown;
  inmuebles: bigint; puntaje_promedio: unknown; bajo: bigint; medio: bigint; alto: bigint; critico: bigint;
}

/** Zonas con conteos por nivel desde puntajes_riesgo (forma `Zona` de api.md). */
export async function consultarZonas(prisma: PrismaService, idZona?: string): Promise<Zona[]> {
  const filtro = idZona ? Prisma.sql`WHERE z.id_zona = ${idZona}` : Prisma.empty;
  const filas = await prisma.$queryRaw<FilaZona[]>`
    SELECT z.id_zona, z.nombre_zona, z.tipo_amenaza, z.umbral_lluvia_mm_h,
           count(p.id_inmueble) AS inmuebles,
           coalesce(round(avg(p.puntaje), 1), 0) AS puntaje_promedio,
           count(*) FILTER (WHERE p.nivel = 'bajo') AS bajo,
           count(*) FILTER (WHERE p.nivel = 'medio') AS medio,
           count(*) FILTER (WHERE p.nivel = 'alto') AS alto,
           count(*) FILTER (WHERE p.nivel = 'critico') AS critico
    FROM zonas_amenaza z
    LEFT JOIN inmuebles i ON i.id_zona = z.id_zona
    LEFT JOIN puntajes_riesgo p ON p.id_inmueble = i.id_inmueble
    ${filtro}
    GROUP BY z.id_zona
    ORDER BY z.id_zona`;
  return filas.map((f) => ({
    id_zona: f.id_zona, nombre_zona: f.nombre_zona, tipo_amenaza: f.tipo_amenaza as TipoAmenaza,
    umbral_lluvia_mm_h: numONull(f.umbral_lluvia_mm_h), inmuebles: num(f.inmuebles),
    puntaje_promedio: num(f.puntaje_promedio),
    por_nivel: { bajo: num(f.bajo), medio: num(f.medio), alto: num(f.alto), critico: num(f.critico) },
  }));
}
