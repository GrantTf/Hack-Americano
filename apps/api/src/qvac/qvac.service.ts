import { Injectable, Logger } from '@nestjs/common';
import type { Nivel, TipoAmenaza } from '@territorio/shared';

const DEFAULT_QVAC_URL = 'https://64.226.114.64/v1/chat/completions';

export interface ContextoReporteQvac {
  tipo_evento: TipoAmenaza;
  descripcion: string;
  lat: number;
  lon: number;
  id_zona: string | null;
  nombre_zona: string | null;
  nivel_amenaza_zona: string | null;
  celda_h3: string | null;
  inmuebles_cercanos: number;
  tiene_foto: boolean;
}

export interface ResultadoTriageQvac {
  severidad: Nivel;
  analisis: string;
  modelo: string;
}

export interface ResumenAdminQvac {
  resumen: string;
  modelo: string;
  total_analizados: number;
}

export interface ContextoPlanQvac {
  zona: {
    id_zona: string;
    nombre_zona: string;
    tipo_amenaza: string;
    inmuebles: number;
    puntaje_promedio: number;
    por_nivel: Record<string, number>;
  };
  poblacion_vulnerable_en_alto_o_critico: {
    personas: number;
    menores_5: number;
    adultos_mayores: number;
    con_discapacidad: number;
  };
  comparacion_financiera?: {
    mitigar_cop: number;
    reubicar_cop: number;
    ahorro_mitigar_cop: number;
  };
  construcciones_nuevas_sin_visita: number;
  reportes_ciudadanos_recientes: number;
  plan_actual: { accion: string; descripcion: string }[];
  intervenciones_disponibles: { intervencion: string; unidad: string }[];
}

export interface SugerenciaPlanQvac {
  justificacion: string;
  acciones: Record<string, unknown>[];
  modelo: string;
}

interface QvacChatResponse {
  model?: string;
  choices?: {
    message?: {
      content?: string | null;
      reasoning_content?: string | null;
    };
  }[];
}

@Injectable()
export class QvacService {
  private readonly logger = new Logger(QvacService.name);

  private get url(): string {
    return process.env.QVAC_API_URL || DEFAULT_QVAC_URL;
  }

  private get apiKey(): string | undefined {
    return process.env.QVAC_API_KEY;
  }

  private async completar(
    messages: { role: 'system' | 'user'; content: string }[],
    timeoutMs = 25000,
    maxTokens = 1024,
  ): Promise<{ content: string; modelo: string } | null> {
    if (!this.apiKey) {
      this.logger.warn('QVAC_API_KEY no configurada; usando análisis de respaldo determinístico.');
      return null;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetch(this.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          messages,
          max_tokens: maxTokens,
          temperature: 0.2,
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const texto = await res.text().catch(() => '');
        this.logger.warn(`QVAC respondió HTTP ${res.status}: ${texto.slice(0, 200)}`);
        return null;
      }

      const data = (await res.json()) as QvacChatResponse;
      const msg = data.choices?.[0]?.message;
      const content = (msg?.content || '').trim();
      if (!content) return null;

      return {
        content,
        modelo: data.model || 'qvac-local',
      };
    } catch (error) {
      this.logger.warn(`Error consultando QVAC: ${(error as Error).message}`);
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  async analizarReporte(ctx: ContextoReporteQvac): Promise<ResultadoTriageQvac> {
    const promptSistema =
      'Eres un analista de gestión del riesgo municipal de Barranquilla en GeoVigía (proyecto de la UNGRD · Ley 1523 de 2012) ejecutándose sobre QVAC. ' +
      'Evalúa un reporte ciudadano georreferenciado. Tu respuesta es una sugerencia para el funcionario o administrador: ' +
      'no decides si el reporte es verdadero ni cambias su estado; eso lo hace una persona después de revisarlo. Responde ÚNICAMENTE con un objeto JSON válido sin bloques markdown, ' +
      'con exactamente las claves: {"severidad":"bajo|medio|alto|critico","analisis":"texto breve en español (máx 3 frases): qué se ve, qué tan grave parece y qué debería verificar el equipo técnico"}. ' +
      'Nunca incluyas datos personales (Ley 1581).';

    const promptUsuario = JSON.stringify({
      tipo_evento: ctx.tipo_evento,
      descripcion: ctx.descripcion,
      coordenadas_gps: { lat: ctx.lat, lon: ctx.lon },
      zona_detectada: ctx.id_zona ? `${ctx.id_zona} (${ctx.nombre_zona ?? ''})` : 'Fuera de polígono registrado',
      nivel_amenaza_zona: ctx.nivel_amenaza_zona ?? 'sin registro',
      celda_h3_res8: ctx.celda_h3 ?? 'N/A',
      inmuebles_en_celda_h3: ctx.inmuebles_cercanos,
      evidencia_fotografica: ctx.tiene_foto ? 'Sí' : 'No',
    });

    const resp = await this.completar([
      { role: 'system', content: promptSistema },
      { role: 'user', content: promptUsuario },
    ]);

    if (resp) {
      const parsed = this.extraerJsonTriage(resp.content);
      if (parsed) {
        return {
          severidad: parsed.severidad,
          analisis: parsed.analisis,
          modelo: resp.modelo,
        };
      }
      return {
        severidad: this.severidadPorDefecto(ctx),
        analisis: resp.content.slice(0, 600),
        modelo: resp.modelo,
      };
    }

    const fallbackNivel = this.severidadPorDefecto(ctx);
    return {
      severidad: fallbackNivel,
      analisis: `Triaje preliminar (${fallbackNivel}): reporte de ${ctx.tipo_evento.replace('_', ' ')} en (${ctx.lat.toFixed(5)}, ${ctx.lon.toFixed(5)})${ctx.id_zona ? ` dentro de ${ctx.id_zona}` : ''}. Se recomienda verificación en campo y seguimiento con CMGRD.`,
      modelo: 'respaldo-local',
    };
  }

  async analizarResumenAdmin(
    reportes: {
      id_reporte: number;
      tipo_evento: string;
      descripcion: string;
      lat: number;
      lon: number;
      id_zona: string | null;
      celda_h3: string | null;
      estado: string;
      severidad_ia: string | null;
      creado_en: string;
    }[],
  ): Promise<ResumenAdminQvac> {
    if (reportes.length === 0) {
      return {
        resumen: 'No hay reportes ciudadanos registrados todavía para analizar.',
        modelo: 'qvac',
        total_analizados: 0,
      };
    }

    const promptSistema =
      'Eres el asistente de análisis operativo de GeoVigía (proyecto UNGRD · Ley 1523 de 2012, Barranquilla), corriendo en QVAC. ' +
      'A partir de la lista de reportes ciudadanos georreferenciados, redacta un informe ejecutivo claro y conciso en español ' +
      'con 3 secciones cortas: 1) Focos prioritarios (zonas/celdas H3 con mayor urgencia), 2) Patrón de eventos (inundación, deslizamiento, incendio), ' +
      '3) Acciones sugeridas para despacho de campo y alertas por zona (Manejo de desastres / SAT). Son sugerencias: la decisión final es del funcionario o administrador. Sin datos personales (Ley 1581).';

    const muestra = reportes.slice(0, 30).map((r) => ({
      id: r.id_reporte,
      tipo: r.tipo_evento,
      zona: r.id_zona ?? 'sin_zona',
      h3: r.celda_h3,
      coords: [Number(r.lat.toFixed(5)), Number(r.lon.toFixed(5))],
      estado: r.estado,
      severidad: r.severidad_ia ?? 'pendiente',
      descripcion: r.descripcion.slice(0, 180),
    }));

    const resp = await this.completar(
      [
        { role: 'system', content: promptSistema },
        { role: 'user', content: JSON.stringify({ total: reportes.length, reportes: muestra }) },
      ],
      35000,
    );

    if (resp) {
      return {
        resumen: resp.content,
        modelo: resp.modelo,
        total_analizados: muestra.length,
      };
    }

    return {
      resumen: `Se recibieron ${reportes.length} reportes ciudadanos. QVAC no respondió a tiempo; prioriza manualmente los reportes marcados como críticos o en zonas de amenaza alta.`,
      modelo: 'respaldo-local',
      total_analizados: muestra.length,
    };
  }


  /**
   * Borrador de plan de intervención para una zona. Es solo una propuesta: el funcionario la revisa,
   * la edita y decide si la guarda. Nunca se guarda sola.
   */
  async sugerirPlanZona(ctx: ContextoPlanQvac): Promise<SugerenciaPlanQvac | null> {
    const promptSistema =
      'Eres un asesor técnico de gestión del riesgo de GeoVigía (proyecto de la UNGRD · Marco Estratégico UNGRD y Ley 1523 de 2012, Barranquilla), corriendo en QVAC. ' +
      'Propón un borrador de plan de intervención AJUSTADO EXCLUSIVAMENTE a los datos de ESTA zona (cita su nombre, tipo de amenaza, puntaje promedio, inmuebles críticos/altos, población vulnerable y comparación financiera). ' +
      'El funcionario o administrador revisará y decidirá; tú solo sugieres. ' +
      'Estructura la justificación siguiendo los 4 ejes del Marco Estratégico UNGRD (sin mencionar años antiguos): ' +
      '1) Conocimiento del riesgo (diagnóstico de la zona y monitoreo / "vigilar"), ' +
      '2) Reducción · Intervención prospectiva y correctiva (control de construcciones nuevas 2026 + obras "mitigar" o "reubicar" lo crítico no mitigable), ' +
      '3) Reducción · Protección financiera (justificar con mitigar_cop vs reubicar_cop), ' +
      '4) Manejo de desastres y transparencia (preparación comunitaria / "comunicar", SAT y respeto estricto a Ley 1581 sin datos personales). ' +
      'Medidas posibles: "mitigar" (Reducción · Intervención correctiva), "reubicar" (Reducción · Reasentamiento), ' +
      '"vigilar" (Conocimiento · Monitoreo y control de ocupación), "comunicar" (Manejo · Preparación comunitaria). ' +
      'Prioriza inmuebles en nivel crítico y alto, y hogares con menores de 5 años, adultos mayores o personas con discapacidad. ' +
      'En "intervencion" usa EXACTAMENTE uno de los nombres de intervenciones_disponibles acorde al tipo de amenaza de esta zona, o null. ' +
      'Responde ÚNICAMENTE con JSON válido, sin markdown, con esta forma: ' +
      '{"justificacion":"3 a 5 frases en español sencillo citando cifras concretas de esta zona y los ejes UNGRD","acciones":[{"accion":"mitigar|reubicar|vigilar|comunicar",' +
      '"descripcion":"acción específica para esta zona en una frase clara","orden_prioridad":1,"intervencion":"nombre o null","cantidad":número o null,' +
      '"inmuebles_objetivo":número,"meta_reduccion_pct":número 0-100,"indicador":"meta verificable"}]}. ' +
      'Entre 2 y 5 acciones. Sin datos personales (Ley 1581).';

    const resp = await this.completar(
      [
        { role: 'system', content: promptSistema },
        { role: 'user', content: JSON.stringify(ctx) },
      ],
      45000,
      2048,
    );
    if (!resp) return null;

    try {
      const match = resp.content.match(/\{[\s\S]*\}/);
      if (!match) return null;
      const obj = JSON.parse(match[0]) as { justificacion?: unknown; acciones?: unknown };
      if (!Array.isArray(obj.acciones)) return null;
      return {
        justificacion: typeof obj.justificacion === 'string' ? obj.justificacion.slice(0, 800) : '',
        acciones: obj.acciones as Record<string, unknown>[],
        modelo: resp.modelo,
      };
    } catch {
      return null;
    }
  }

  private extraerJsonTriage(raw: string): { severidad: Nivel; analisis: string } | null {
    try {
      const match = raw.match(/\{[\s\S]*\}/);
      if (!match) return null;
      const obj = JSON.parse(match[0]) as { severidad?: string; analisis?: string };
      const sev = (obj.severidad ?? '').toLowerCase().trim();
      const validos: Nivel[] = ['bajo', 'medio', 'alto', 'critico'];
      if (validos.includes(sev as Nivel) && typeof obj.analisis === 'string' && obj.analisis.trim()) {
        return { severidad: sev as Nivel, analisis: obj.analisis.trim().slice(0, 600) };
      }
      return null;
    } catch {
      return null;
    }
  }

  private severidadPorDefecto(ctx: ContextoReporteQvac): Nivel {
    const amenaza = (ctx.nivel_amenaza_zona ?? '').toLowerCase();
    if (amenaza === 'alta' || amenaza === 'critico' || ctx.inmuebles_cercanos >= 20) return 'alto';
    if (amenaza === 'media' || ctx.inmuebles_cercanos >= 5) return 'medio';
    return 'bajo';
  }
}
