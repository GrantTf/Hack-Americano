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
          max_tokens: 1024,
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
      'Eres un analista de gestión del riesgo municipal de Barranquilla (Territorio Previene) ejecutándose sobre QVAC. ' +
      'Evalúa un reporte ciudadano georreferenciado y responde ÚNICAMENTE con un objeto JSON válido sin bloques markdown, ' +
      'con exactamente las claves: {"severidad":"bajo|medio|alto|critico","analisis":"texto breve en español (máx 3 frases) con riesgo estimado y acción recomendada para el administrador"}. ' +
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
      'Eres el asistente de análisis operativo del administrador de Territorio Previene (Barranquilla), corriendo en QVAC. ' +
      'A partir de la lista de reportes ciudadanos georreferenciados, redacta un informe ejecutivo claro y conciso en español ' +
      'con 3 secciones cortas: 1) Focos prioritarios (zonas/celdas H3 con mayor urgencia), 2) Patrón de eventos (inundación, deslizamiento, incendio), ' +
      '3) Acciones recomendadas para despacho de campo y alertas por zona. Sin datos personales (Ley 1581).';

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
