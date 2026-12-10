import { Injectable } from '@nestjs/common';
import type { Alerta, ImpactoPlan, Nivel, PublicoBarrios, PublicoResumen, ResumenPorBarrio, ResumenPorZona } from '@territorio/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import { num } from '../comun/numeros.js';
import { porNivelVacio } from '../comun/zonas.js';
import { consultarImpacto } from './impacto.js';

/** Ley 1581: ningún grupo público puede tener menos de este número de inmuebles. */
export const MINIMO_GRUPO = 5;

interface Fila { grupo: string; nombre: string | null; nivel: Nivel; inmuebles: bigint; personas: bigint | null }
interface Grupo { clave: string; nombre: string; inmuebles: number; por_nivel: Record<Nivel, number> }

/** Agrupa filas (grupo, nivel) y fusiona en "otros" los grupos con menos de MINIMO_GRUPO inmuebles. */
export function agrupar(filas: Fila[]) {
  const grupos = new Map<string, Grupo>();
  const total = porNivelVacio();
  let inmuebles = 0;
  let personas = 0;
  for (const f of filas) {
    const n = num(f.inmuebles);
    const g = grupos.get(f.grupo) ?? { clave: f.grupo, nombre: f.nombre ?? f.grupo, inmuebles: 0, por_nivel: porNivelVacio() };
    g.inmuebles += n;
    g.por_nivel[f.nivel] += n;
    grupos.set(f.grupo, g);
    total[f.nivel] += n;
    inmuebles += n;
    personas += num(f.personas);
  }
  const visibles: Grupo[] = [];
  const otros: Grupo = { clave: 'otros', nombre: 'otros', inmuebles: 0, por_nivel: porNivelVacio() };
  for (const g of grupos.values()) {
    if (g.inmuebles >= MINIMO_GRUPO) visibles.push(g);
    else {
      otros.inmuebles += g.inmuebles;
      for (const k of Object.keys(g.por_nivel) as Nivel[]) otros.por_nivel[k] += g.por_nivel[k];
    }
  }
  // "otros" también debe cumplir el mínimo; si no, no se muestra.
  if (otros.inmuebles >= MINIMO_GRUPO) visibles.push(otros);
  return { inmuebles, personas, por_nivel: total, grupos: visibles };
}

@Injectable()
export class PublicoService {
  constructor(private readonly prisma: PrismaService) {}

  async resumen(): Promise<PublicoResumen> {
    const filas = await this.prisma.$queryRaw<Fila[]>`
      SELECT i.id_zona AS grupo, z.nombre_zona AS nombre, p.nivel,
             count(*) AS inmuebles, sum(i.num_personas) AS personas
      FROM inmuebles i
      JOIN puntajes_riesgo p USING (id_inmueble)
      JOIN zonas_amenaza z ON z.id_zona = i.id_zona
      GROUP BY i.id_zona, z.nombre_zona, p.nivel
      ORDER BY i.id_zona`;
    const a = agrupar(filas);
    const por_zona: ResumenPorZona[] = a.grupos.map((g) => ({
      id_zona: g.clave, nombre_zona: g.nombre, inmuebles: g.inmuebles, por_nivel: g.por_nivel,
    }));
    return { inmuebles: a.inmuebles, personas_expuestas: a.personas, por_nivel: a.por_nivel, por_zona };
  }

  async barrios(): Promise<PublicoBarrios> {
    const filas = await this.prisma.$queryRaw<Fila[]>`
      SELECT initcap(lower(trim(i.barrio))) AS grupo, NULL AS nombre, p.nivel,
             count(*) AS inmuebles, sum(i.num_personas) AS personas
      FROM inmuebles i JOIN puntajes_riesgo p USING (id_inmueble)
      GROUP BY 1, p.nivel
      ORDER BY 1`;
    const a = agrupar(filas);
    const por_barrio: ResumenPorBarrio[] = a.grupos.map((g) => ({ barrio: g.nombre, inmuebles: g.inmuebles, por_nivel: g.por_nivel }));
    return { inmuebles: a.inmuebles, personas_expuestas: a.personas, por_nivel: a.por_nivel, por_barrio };
  }

  /** Impacto estimado del plan por zona (antes / después). Solo agregados. */
  impacto(): Promise<ImpactoPlan> {
    return consultarImpacto(this.prisma);
  }

  /** Últimas 20 alertas por zona. Nunca las de hogar. */
  async alertas(): Promise<Alerta[]> {
    const filas = await this.prisma.notificaciones.findMany({
      where: { tipo: 'zona', id_zona: { not: null }, estado: { in: ['enviada', 'simulada'] } },
      orderBy: { creado_en: 'desc' },
      take: 20,
      select: { id_notificacion: true, id_zona: true, titulo: true, mensaje: true, creado_en: true },
    });
    return filas.map((f) => ({ ...f, id_zona: f.id_zona as string, creado_en: f.creado_en.toISOString() }));
  }
}
