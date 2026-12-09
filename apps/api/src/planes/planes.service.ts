import { Injectable } from '@nestjs/common';
import type { Accion, AccionPlan, PlanZona } from '@territorio/shared';
import type { planes_zona } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { invalido, noEncontrado } from '../comun/errores.js';
import { num, numONull } from '../comun/numeros.js';
import { consultarZonas } from '../comun/zonas.js';
import type { AccionPlanDto } from './dto.js';

export const INTERVENCION_REUBICAR = 'Reubicación de vivienda (VIP/VIS)';

const aAccion = (a: planes_zona): AccionPlan => ({
  id_plan: a.id_plan, accion: a.accion as Accion, descripcion: a.descripcion, orden_prioridad: a.orden_prioridad,
  intervencion: a.intervencion, cantidad: numONull(a.cantidad), costo_estimado_cop: numONull(a.costo_estimado_cop),
  inmuebles_objetivo: a.inmuebles_objetivo, meta_reduccion_pct: numONull(a.meta_reduccion_pct), indicador: a.indicador,
});

@Injectable()
export class PlanesService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Plan de una zona con costo total y comparación (spec de Gianca, historia 4).
   * > Supuesto: mitigar_cop = suma de las acciones "mitigar"; reubicar_cop = costo de reubicar todas las
   * > viviendas en nivel alto o crítico de la zona (alternativa a mitigar), con el costo de referencia.
   */
  async plan(idZona: string): Promise<PlanZona> {
    const [zona] = await consultarZonas(this.prisma, idZona);
    if (!zona) throw noEncontrado('Zona no encontrada');
    const [acciones, reub] = await Promise.all([
      this.prisma.planes_zona.findMany({ where: { id_zona: idZona }, orderBy: [{ orden_prioridad: 'asc' }, { id_plan: 'asc' }] }),
      this.prisma.costos_referencia.findUnique({ where: { intervencion: INTERVENCION_REUBICAR } }),
    ]);
    const lista = acciones.map(aAccion);
    const suma = (xs: AccionPlan[]) => xs.reduce((s, a) => s + (a.costo_estimado_cop ?? 0), 0);
    const enRiesgo = zona.por_nivel.alto + zona.por_nivel.critico;
    return {
      zona,
      acciones: lista,
      costo_total_cop: suma(lista),
      comparacion: {
        mitigar_cop: suma(lista.filter((a) => a.accion === 'mitigar')),
        reubicar_cop: num(reub?.costo_referencia_cop) * enRiesgo,
      },
    };
  }

  /** Reemplaza todas las acciones de la zona en una transacción. */
  async reemplazar(idZona: string, acciones: AccionPlanDto[]): Promise<PlanZona> {
    if (!(await this.prisma.zonas_amenaza.findUnique({ where: { id_zona: idZona }, select: { id_zona: true } }))) {
      throw noEncontrado('Zona no encontrada');
    }
    const costos = new Map(
      (await this.prisma.costos_referencia.findMany()).map((c) => [c.intervencion, Number(c.costo_referencia_cop)]),
    );
    const filas = acciones.map((a) => {
      if (a.intervencion && !costos.has(a.intervencion)) throw invalido(`Intervención desconocida: ${a.intervencion}`);
      const calculado = a.intervencion && a.cantidad != null ? costos.get(a.intervencion)! * a.cantidad : null;
      return {
        id_zona: idZona, accion: a.accion, descripcion: a.descripcion, orden_prioridad: a.orden_prioridad,
        intervencion: a.intervencion ?? null, cantidad: a.cantidad ?? null,
        costo_estimado_cop: a.costo_estimado_cop ?? calculado,
        inmuebles_objetivo: a.inmuebles_objetivo ?? null, meta_reduccion_pct: a.meta_reduccion_pct ?? null,
        indicador: a.indicador ?? null,
      };
    });
    await this.prisma.$transaction([
      this.prisma.planes_zona.deleteMany({ where: { id_zona: idZona } }),
      this.prisma.planes_zona.createMany({ data: filas }),
    ]);
    return this.plan(idZona);
  }
}
