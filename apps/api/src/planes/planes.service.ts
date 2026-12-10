import { Injectable } from '@nestjs/common';
import type { Accion, AccionPlan, PlanZona } from '@territorio/shared';
import type { planes_zona } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { invalido, noEncontrado } from '../comun/errores.js';
import { num, numONull } from '../comun/numeros.js';
import { consultarZonas } from '../comun/zonas.js';
import type { AccionPlanDto } from './dto.js';
import { QvacService } from '../qvac/qvac.service.js';

const ACCIONES: Accion[] = ['mitigar', 'reubicar', 'vigilar', 'comunicar'];

/** Borrador de plan que devuelve QVAC (o las reglas de respaldo). No se guarda hasta que el funcionario lo decida. */
export interface SugerenciaPlan {
  id_zona: string;
  origen: 'qvac' | 'reglas';
  modelo: string;
  justificacion: string;
  acciones: AccionPlan[];
  aviso: string;
}

export const INTERVENCION_REUBICAR = 'Reubicación de vivienda (VIP/VIS)';

const aAccion = (a: planes_zona): AccionPlan => ({
  id_plan: a.id_plan, accion: a.accion as Accion, descripcion: a.descripcion, orden_prioridad: a.orden_prioridad,
  intervencion: a.intervencion, cantidad: numONull(a.cantidad), costo_estimado_cop: numONull(a.costo_estimado_cop),
  inmuebles_objetivo: a.inmuebles_objetivo, meta_reduccion_pct: numONull(a.meta_reduccion_pct), indicador: a.indicador,
});

@Injectable()
export class PlanesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly qvac: QvacService,
  ) {}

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

  /**
   * Pide a QVAC un borrador de plan para la zona. Si QVAC no responde o responde algo inválido,
   * usa reglas simples. Nunca escribe en la base: el funcionario revisa y guarda con PUT /planes/:id_zona.
   */
  async sugerir(idZona: string): Promise<SugerenciaPlan> {
    const actual = await this.plan(idZona); // 404 si la zona no existe
    const zona = actual.zona;
    const [vuln, nuevas, reportes, costos] = await Promise.all([
      this.prisma.$queryRaw<{ personas: number; menores_5: number; adultos_mayores: number; con_discapacidad: number }[]>`
        SELECT COALESCE(SUM(i.num_personas),0)::int AS personas, COALESCE(SUM(i.menores_5),0)::int AS menores_5,
               COALESCE(SUM(i.adultos_mayores),0)::int AS adultos_mayores,
               COALESCE(SUM(i.personas_discapacidad),0)::int AS con_discapacidad
        FROM inmuebles i JOIN puntajes_riesgo p ON p.id_inmueble = i.id_inmueble
        WHERE i.id_zona = ${idZona} AND p.nivel IN ('alto','critico')`,
      this.prisma.$queryRaw<{ n: number }[]>`
        SELECT COUNT(*)::int AS n FROM inmuebles i JOIN puntajes_riesgo p ON p.id_inmueble = i.id_inmueble
        WHERE i.id_zona = ${idZona} AND p.alerta_construccion_nueva = true AND i.fecha_ultima_visita IS NULL`,
      this.prisma.$queryRaw<{ n: number }[]>`
        SELECT COUNT(*)::int AS n FROM information_schema.tables WHERE table_name = 'reportes_ciudadanos'`
        .then(async ([t]) => (t?.n ? this.prisma.$queryRaw<{ n: number }[]>`
          SELECT COUNT(*)::int AS n FROM reportes_ciudadanos
          WHERE id_zona = ${idZona} AND creado_en > now() - interval '90 days'` : [{ n: 0 }])),
      this.prisma.costos_referencia.findMany({ orderBy: { intervencion: 'asc' } }),
    ]);
    const v = vuln[0] ?? { personas: 0, menores_5: 0, adultos_mayores: 0, con_discapacidad: 0 };
    const nombresIntervencion = new Set(costos.map((c) => c.intervencion));
    const costoDe = new Map(costos.map((c) => [c.intervencion, Number(c.costo_referencia_cop)]));

    const ia = await this.qvac.sugerirPlanZona({
      zona: {
        id_zona: zona.id_zona, nombre_zona: zona.nombre_zona, tipo_amenaza: zona.tipo_amenaza,
        inmuebles: zona.inmuebles, puntaje_promedio: zona.puntaje_promedio, por_nivel: zona.por_nivel,
      },
      poblacion_vulnerable_en_alto_o_critico: v,
      comparacion_financiera: {
        mitigar_cop: actual.comparacion.mitigar_cop,
        reubicar_cop: actual.comparacion.reubicar_cop,
        ahorro_mitigar_cop: Math.max(0, actual.comparacion.reubicar_cop - actual.comparacion.mitigar_cop),
      },
      construcciones_nuevas_sin_visita: nuevas[0]?.n ?? 0,
      reportes_ciudadanos_recientes: reportes[0]?.n ?? 0,
      plan_actual: actual.acciones.map((a) => ({ accion: a.accion, descripcion: a.descripcion })),
      intervenciones_disponibles: costos.map((c) => ({ intervencion: c.intervencion, unidad: c.unidad })),
    });

    const aviso = 'Borrador sugerido. Revísalo y ajústalo: el plan solo cambia cuando un funcionario lo guarda.';
    const limpias = (ia?.acciones ?? [])
      .map((a, i): AccionPlan | null => {
        const accion = (typeof a.accion === 'string' ? a.accion : '').toLowerCase() as Accion;
        const descripcion = typeof a.descripcion === 'string' ? a.descripcion.trim().slice(0, 300) : '';
        if (!ACCIONES.includes(accion) || !descripcion) return null;
        const intervencion = typeof a.intervencion === 'string' && nombresIntervencion.has(a.intervencion) ? a.intervencion : null;
        const entero = (x: unknown, max: number) => {
          const n = Math.round(Number(x));
          return Number.isFinite(n) && n >= 0 ? Math.min(n, max) : null;
        };
        const cantidad = intervencion ? entero(a.cantidad, 100_000) : null;
        return {
          id_plan: -(i + 1), accion, descripcion, orden_prioridad: i + 1, intervencion, cantidad,
          costo_estimado_cop: intervencion && cantidad != null ? (costoDe.get(intervencion) ?? 0) * cantidad : null,
          inmuebles_objetivo: entero(a.inmuebles_objetivo, zona.inmuebles),
          meta_reduccion_pct: entero(a.meta_reduccion_pct, 100),
          indicador: typeof a.indicador === 'string' ? a.indicador.slice(0, 200) : null,
        };
      })
      .filter((a): a is AccionPlan => a !== null)
      .slice(0, 6);

    if (limpias.length > 0) {
      return { id_zona: idZona, origen: 'qvac', modelo: ia!.modelo, justificacion: ia!.justificacion, acciones: limpias, aviso };
    }
    return {
      id_zona: idZona, origen: 'reglas', modelo: 'reglas-locales',
      justificacion: 'QVAC no respondió a tiempo. Este borrador sale de reglas simples: reubicar o mitigar lo crítico, ' +
        'mitigar lo alto, vigilar construcciones nuevas y avisar a las familias.',
      acciones: this.borradorPorReglas(zona, nuevas[0]?.n ?? 0),
      aviso,
    };
  }

  private borradorPorReglas(zona: PlanZona['zona'], nuevasSinVisita: number): AccionPlan[] {
    const base = { intervencion: null, cantidad: null, costo_estimado_cop: null };
    const acciones: Omit<AccionPlan, 'id_plan' | 'orden_prioridad'>[] = [];
    const { critico, alto } = zona.por_nivel;
    if (critico > 0) {
      acciones.push({ ...base, accion: zona.tipo_amenaza === 'deslizamiento' ? 'reubicar' : 'mitigar',
        descripcion: `Atender primero los ${critico} inmuebles en nivel crítico`, inmuebles_objetivo: critico,
        meta_reduccion_pct: 60, indicador: 'Inmuebles críticos atendidos' });
    }
    if (alto > 0) {
      acciones.push({ ...base, accion: 'mitigar', descripcion: `Mejorar los ${alto} inmuebles en nivel alto`,
        inmuebles_objetivo: alto, meta_reduccion_pct: 35, indicador: 'Inmuebles que bajan a nivel medio' });
    }
    if (nuevasSinVisita > 0) {
      acciones.push({ ...base, accion: 'vigilar', descripcion: `Visitar las ${nuevasSinVisita} construcciones nuevas sin visita técnica`,
        inmuebles_objetivo: nuevasSinVisita, meta_reduccion_pct: 10, indicador: 'Visitas técnicas realizadas' });
    }
    acciones.push({ ...base, accion: 'comunicar', descripcion: 'Avisar a las familias de la zona qué hacer antes y durante el evento',
      inmuebles_objetivo: zona.inmuebles, meta_reduccion_pct: 5, indicador: 'Familias informadas' });
    return acciones.map((a, i) => ({ ...a, id_plan: -(i + 1), orden_prioridad: i + 1 }));
  }
}
