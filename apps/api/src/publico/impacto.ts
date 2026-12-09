import type { ImpactoPlan, ImpactoZona, TipoAmenaza } from '@territorio/shared';
import { num } from '../comun/numeros.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { MINIMO_GRUPO } from './publico.service.js';

/**
 * Cálculo de impacto del plan de prevención (antes / después) por zona.
 *
 * Método (estimación, se explica en la web):
 * 1. Reubicar: salen de la exposición los N inmuebles objetivo de la acción "reubicar", tomando primero
 *    los críticos (≥ 80) en amenaza alta y luego los de mayor puntaje.
 * 2. Mitigar, vigilar y comunicar: cada acción reduce el puntaje en su `meta_reduccion_pct`, solo en
 *    sus `inmuebles_objetivo`, empezando por los de mayor puntaje. Si varias acciones caen sobre el
 *    mismo inmueble, las reducciones se combinan: puntaje × (1 − m1) × (1 − m2) …
 * 3. El nivel después se recalcula con los mismos cortes del modelo (80 / 60 / 40).
 *
 * Solo agregados por zona; zonas con menos de 5 inmuebles no se publican (Ley 1581).
 */
export const METODO_IMPACTO =
  'Reubicación de los inmuebles objetivo (críticos en amenaza alta primero) y, para el resto, ' +
  'reducción del puntaje según la meta de cada acción aplicada a sus inmuebles objetivo de mayor puntaje. ' +
  'Niveles recalculados con los cortes del modelo (80/60/40). Es una estimación del plan, no una medición.';

interface FilaImpacto {
  id_zona: string; nombre_zona: string; tipo_amenaza: string;
  inmuebles: bigint; personas: bigint | null;
  puntaje_antes: unknown; puntaje_despues: unknown;
  criticos_antes: bigint; criticos_despues: bigint; altos_antes: bigint; altos_despues: bigint;
  reubicados: bigint; personas_reubicadas: bigint | null;
  inmuebles_bajan_nivel: bigint; personas_bajan_nivel: bigint | null;
  personas_critico_alto_antes: bigint | null; personas_critico_alto_despues: bigint | null;
  costo_cop: unknown;
}

export function armarImpacto(filas: FilaImpacto[]): ImpactoPlan {
  const por_zona: ImpactoZona[] = filas
    .filter((f) => num(f.inmuebles) >= MINIMO_GRUPO)
    .map((f) => ({
      id_zona: f.id_zona,
      nombre_zona: f.nombre_zona,
      tipo_amenaza: f.tipo_amenaza as TipoAmenaza,
      inmuebles: num(f.inmuebles),
      personas: num(f.personas),
      puntaje_antes: num(f.puntaje_antes),
      puntaje_despues: num(f.puntaje_despues),
      criticos_antes: num(f.criticos_antes),
      criticos_despues: num(f.criticos_despues),
      altos_antes: num(f.altos_antes),
      altos_despues: num(f.altos_despues),
      reubicados: num(f.reubicados),
      personas_reubicadas: num(f.personas_reubicadas),
      inmuebles_bajan_nivel: num(f.inmuebles_bajan_nivel),
      personas_bajan_nivel: num(f.personas_bajan_nivel),
      personas_critico_alto_antes: num(f.personas_critico_alto_antes),
      personas_critico_alto_despues: num(f.personas_critico_alto_despues),
      costo_cop: num(f.costo_cop),
    }));

  const sumar = (k: keyof ImpactoZona) => por_zona.reduce((a, z) => a + (z[k] as number), 0);
  const inmuebles = sumar('inmuebles');
  const reubicados = sumar('reubicados');
  // Promedios ponderados por inmuebles (antes) y por inmuebles que siguen en sitio (después).
  const puntaje_antes = inmuebles ? por_zona.reduce((a, z) => a + z.puntaje_antes * z.inmuebles, 0) / inmuebles : 0;
  const enSitio = inmuebles - reubicados;
  const puntaje_despues = enSitio
    ? por_zona.reduce((a, z) => a + z.puntaje_despues * (z.inmuebles - z.reubicados), 0) / enSitio
    : 0;
  const costo_cop = sumar('costo_cop');
  const personas_bajan_nivel = sumar('personas_bajan_nivel');

  return {
    metodo: METODO_IMPACTO,
    total: {
      inmuebles,
      personas: sumar('personas'),
      puntaje_antes: Math.round(puntaje_antes * 10) / 10,
      puntaje_despues: Math.round(puntaje_despues * 10) / 10,
      criticos_antes: sumar('criticos_antes'),
      criticos_despues: sumar('criticos_despues'),
      altos_antes: sumar('altos_antes'),
      altos_despues: sumar('altos_despues'),
      reubicados,
      personas_reubicadas: sumar('personas_reubicadas'),
      inmuebles_bajan_nivel: sumar('inmuebles_bajan_nivel'),
      personas_bajan_nivel,
      personas_critico_alto_antes: sumar('personas_critico_alto_antes'),
      personas_critico_alto_despues: sumar('personas_critico_alto_despues'),
      costo_cop,
      costo_por_persona_protegida_cop: personas_bajan_nivel ? Math.round(costo_cop / personas_bajan_nivel) : null,
    },
    por_zona,
  };
}

export async function consultarImpacto(prisma: PrismaService): Promise<ImpactoPlan> {
  const filas = await prisma.$queryRaw<FilaImpacto[]>`
    WITH plan AS (
      SELECT id_zona,
             coalesce(sum(inmuebles_objetivo) FILTER (WHERE accion = 'reubicar'), 0) AS n_reubicar,
             coalesce(sum(costo_estimado_cop), 0) AS costo
      FROM planes_zona GROUP BY id_zona),
    base AS (
      SELECT i.id_inmueble, i.id_zona, p.puntaje::float8 AS puntaje, p.nivel,
             coalesce(i.num_personas, 0) AS personas,
             row_number() OVER (PARTITION BY i.id_zona
                                ORDER BY (p.puntaje >= 80 AND i.nivel_amenaza = 'alta') DESC, p.puntaje DESC, i.id_inmueble) AS rk
      FROM inmuebles i JOIN puntajes_riesgo p USING (id_inmueble)
      WHERE i.id_zona IS NOT NULL),
    marcado AS (
      SELECT b.*, b.rk <= coalesce(pl.n_reubicar, 0) AS reubicado, b.rk - coalesce(pl.n_reubicar, 0) AS rk_resto
      FROM base b LEFT JOIN plan pl USING (id_zona)),
    factor AS (
      SELECT m.id_inmueble,
             exp(coalesce(sum(ln(1 - least(pz.meta_reduccion_pct, 95)::float8 / 100)), 0)) AS f
      FROM marcado m
      LEFT JOIN planes_zona pz
        ON pz.id_zona = m.id_zona AND pz.accion <> 'reubicar' AND NOT m.reubicado
       AND m.rk_resto <= coalesce(pz.inmuebles_objetivo, 0)
      GROUP BY m.id_inmueble),
    niv AS (
      SELECT m.*, m.puntaje * f.f AS puntaje_despues,
             array_position(ARRAY['bajo','medio','alto','critico'], m.nivel) AS r_antes,
             CASE WHEN m.reubicado THEN NULL
                  WHEN m.puntaje * f.f >= 80 THEN 4 WHEN m.puntaje * f.f >= 60 THEN 3
                  WHEN m.puntaje * f.f >= 40 THEN 2 ELSE 1 END AS r_despues
      FROM marcado m JOIN factor f USING (id_inmueble))
    SELECT z.id_zona, z.nombre_zona, z.tipo_amenaza,
           count(*) AS inmuebles, sum(n.personas) AS personas,
           round(avg(n.puntaje)::numeric, 1) AS puntaje_antes,
           coalesce(round((avg(n.puntaje_despues) FILTER (WHERE NOT n.reubicado))::numeric, 1), 0) AS puntaje_despues,
           count(*) FILTER (WHERE n.r_antes = 4) AS criticos_antes,
           count(*) FILTER (WHERE n.r_despues = 4) AS criticos_despues,
           count(*) FILTER (WHERE n.r_antes = 3) AS altos_antes,
           count(*) FILTER (WHERE n.r_despues = 3) AS altos_despues,
           count(*) FILTER (WHERE n.reubicado) AS reubicados,
           coalesce(sum(n.personas) FILTER (WHERE n.reubicado), 0) AS personas_reubicadas,
           count(*) FILTER (WHERE n.reubicado OR n.r_despues < n.r_antes) AS inmuebles_bajan_nivel,
           coalesce(sum(n.personas) FILTER (WHERE n.reubicado OR n.r_despues < n.r_antes), 0) AS personas_bajan_nivel,
           coalesce(sum(n.personas) FILTER (WHERE n.r_antes >= 3), 0) AS personas_critico_alto_antes,
           coalesce(sum(n.personas) FILTER (WHERE n.r_despues >= 3), 0) AS personas_critico_alto_despues,
           coalesce(max(pl.costo), 0) AS costo_cop
    FROM niv n
    JOIN zonas_amenaza z ON z.id_zona = n.id_zona
    LEFT JOIN plan pl ON pl.id_zona = n.id_zona
    GROUP BY z.id_zona, z.nombre_zona, z.tipo_amenaza
    ORDER BY z.id_zona`;
  return armarImpacto(filas);
}
