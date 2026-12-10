// Tipos compartidos · copia fiel de docs/sdd/contracts/api.md (dueño: Gianca).
// Cambios solo vía docs/sdd/cambios/.

export type Nivel = 'bajo' | 'medio' | 'alto' | 'critico';
export type TipoAmenaza = 'inundacion' | 'deslizamiento' | 'incendio_forestal';
export type Accion = 'mitigar' | 'reubicar' | 'vigilar' | 'comunicar';

export interface Factor { variable: string; valor: string | number | null; puntos: number; max: number; imputado?: boolean }
export interface Explicacion { amenaza: number; fisica: number; social: number; detalle: Factor[]; texto: string }

export interface InmuebleResumen {
  id_inmueble: string; barrio: string; id_zona: string; tipo_amenaza: TipoAmenaza;
  lat: number; lon: number; puntaje: number; nivel: Nivel;
  num_personas: number; alerta_construccion_nueva: boolean;
}
export interface InmuebleDetalle extends InmuebleResumen {
  direccion_aprox: string; material_predominante: string | null; estado_estructural: string | null;
  tipo_ocupacion: string; anio_construccion_aprox: number; explicacion: Explicacion;
  hogares: { id_hogar: string; num_personas: number; acepta_notificaciones: boolean; canal_contacto_preferido: string }[];
}
export interface Zona {
  id_zona: string; nombre_zona: string; tipo_amenaza: TipoAmenaza; umbral_lluvia_mm_h: number | null;
  inmuebles: number; puntaje_promedio: number; por_nivel: Record<Nivel, number>;
}
export interface AccionPlan {
  id_plan: number; accion: Accion; descripcion: string; orden_prioridad: number;
  intervencion: string | null; cantidad: number | null; costo_estimado_cop: number | null;
  inmuebles_objetivo: number | null; meta_reduccion_pct: number | null; indicador: string | null;
}
export interface PlanZona {
  zona: Zona; acciones: AccionPlan[]; costo_total_cop: number;
  comparacion: { mitigar_cop: number; reubicar_cop: number };
}
/** Borrador de plan sugerido por QVAC (o reglas de respaldo). No se guarda solo. */
export interface SugerenciaPlan {
  id_zona: string; origen: 'qvac' | 'reglas'; modelo: string; justificacion: string; acciones: AccionPlan[]; aviso: string;
}
export interface Alerta { id_notificacion: number; id_zona: string; titulo: string; mensaje: string; creado_en: string }
export interface Pagina<T> { datos: T[]; total: number; pagina: number; por_pagina: number }

// Errores: { "error": "texto", "codigo": "NO_AUTORIZADO" | "NO_ENCONTRADO" | "INVALIDO" }
export interface ErrorApi { error: string; codigo: 'NO_AUTORIZADO' | 'NO_ENCONTRADO' | 'INVALIDO' }

// ---- Respuestas descritas en texto en api.md y roles-permisos.md ----

import type { Rol } from './permisos.js';

export interface UsuarioSesion { id: number; nombre: string; rol: Rol }
export interface RespuestaLogin { token: string; usuario: UsuarioSesion }

export interface Registro {
  email: string; password: string; nombre: string; zonas: string[]; acepta_notificaciones: boolean;
  /** Permiso que devuelve verificarCodigo. Obligatorio cuando la API tiene correo configurado. */
  token_verificacion?: string;
}
export type PropositoCodigo = 'registro' | 'recuperar';

export interface Perfil {
  id: number; email: string; nombre: string | null; rol: Rol; id_hogar: string | null;
  zonas: string[]; acepta_notificaciones: boolean;
}
export type CambioPerfil = Partial<Pick<Perfil, 'nombre' | 'zonas' | 'acepta_notificaciones'>>;

export interface MiHogar { nivel: Nivel; puntaje: number; explicacion: Explicacion; que_hacer: string[]; zona: Zona }

export interface UsuarioAdmin extends Perfil { activo: boolean; creado_en: string }

/** "Mi hogar": el ciudadano pide vincular su casa y un admin lo confirma. */
export interface SolicitudHogar {
  id_solicitud: number; id_usuario: number; email: string; nombre: string | null;
  direccion: string; barrio: string | null; codigo_predial: string | null;
  estado: 'pendiente' | 'aprobada' | 'rechazada'; id_hogar: string | null; nota: string | null;
  creado_en: string; resuelto_en: string | null;
}
export interface NuevaSolicitudHogar { direccion: string; barrio?: string; codigo_predial?: string }
export interface CandidatoHogar {
  id_hogar: string; id_inmueble: string; codigo_predial: string | null; direccion_aprox: string | null;
  barrio: string; id_zona: string | null; num_personas: number | null;
}

export interface ResumenPorZona { id_zona: string; nombre_zona: string; inmuebles: number; por_nivel: Record<Nivel, number> }
export interface PublicoResumen {
  inmuebles: number; personas_expuestas: number; por_nivel: Record<Nivel, number>; por_zona: ResumenPorZona[];
}
export interface ResumenPorBarrio { barrio: string; inmuebles: number; por_nivel: Record<Nivel, number> }
export interface PublicoBarrios {
  inmuebles: number; personas_expuestas: number; por_nivel: Record<Nivel, number>; por_barrio: ResumenPorBarrio[];
}

/** Cálculo de impacto del plan: antes y después por zona (agregado, Ley 1581). */
export interface ImpactoZona {
  id_zona: string; nombre_zona: string; tipo_amenaza: TipoAmenaza;
  inmuebles: number; personas: number;
  puntaje_antes: number; puntaje_despues: number;
  criticos_antes: number; criticos_despues: number;
  altos_antes: number; altos_despues: number;
  reubicados: number; personas_reubicadas: number;
  inmuebles_bajan_nivel: number; personas_bajan_nivel: number;
  personas_critico_alto_antes: number; personas_critico_alto_despues: number;
  costo_cop: number;
}
export interface ImpactoPlan {
  metodo: string;
  total: Omit<ImpactoZona, 'id_zona' | 'nombre_zona' | 'tipo_amenaza'> & { costo_por_persona_protegida_cop: number | null };
  por_zona: ImpactoZona[];
}

export type Plataforma = 'android' | 'ios';
export interface RegistroDispositivo { token_fcm: string; plataforma: Plataforma; zonas: string[] }

export type TipoNotificacion = 'zona' | 'hogar';
export type CanalNotificacion = 'push' | 'whatsapp' | 'sms' | 'llamada' | 'visita';
export type EstadoNotificacion = 'enviada' | 'simulada' | 'fallida' | 'bloqueada_sin_consentimiento';
export interface Notificacion {
  id_notificacion: number; tipo: TipoNotificacion; canal: CanalNotificacion; id_zona: string | null;
  id_hogar: string | null; motivo: string; titulo: string; mensaje: string; estado: EstadoNotificacion; creado_en: string;
}

// GeoJSON mínimo (sin dependencias)
export interface Feature<P = Record<string, unknown>> {
  type: 'Feature'; geometry: { type: string; coordinates: unknown }; properties: P;
}
export interface FeatureCollection<P = Record<string, unknown>> { type: 'FeatureCollection'; features: Feature<P>[] }

// Hexágonos H3 (GET /mapa/hexagonos, /mapa/hexagonos/:celda/vecinos). Ver docs/sdd/cambios/2026-12-09-1605-sergio-hexagonos-h3.md
export interface HexagonoRiesgo {
  celda: string;
  resolucion: number;
  inmuebles: number;
  puntaje_promedio: number;
  nivel_predominante: Nivel;
  personas_expuestas: number;
  eventos_historicos: number;
  es_centro?: boolean;          // solo en /vecinos: true para la celda consultada
}

export interface ResumenOtrosHexagonos {
  celdas: number;
  inmuebles: number;
  puntaje_promedio: number;
  personas_expuestas: number;
  eventos_historicos: number;
  nivel_predominante: Nivel;
}

export interface HexagonosFeatureCollection extends FeatureCollection<HexagonoRiesgo> {
  otros?: ResumenOtrosHexagonos | null;   // celdas con < 5 inmuebles, agrupadas (Ley 1581)
}

// ---- Reportes ciudadanos (Sergio · mapa/reportes). Solo la app crea reportes; la web los revisa.
export type EstadoReporte = 'pendiente' | 'en_revision' | 'verificado' | 'descartado';

export interface NuevoReporteCiudadano {
  tipo_evento: TipoAmenaza;
  descripcion: string;
  lat: number;
  lon: number;
  precision_gps_m?: number;
  foto_data_url?: string;
  foto_capturada_en?: string;
  reportado_por?: string;
}

export interface ReporteCiudadano {
  id_reporte: number;
  tipo_evento: TipoAmenaza;
  descripcion: string;
  lat: number;
  lon: number;
  precision_gps_m: number | null;
  id_zona: string | null;
  nombre_zona: string | null;
  celda_h3: string | null;
  foto_data_url: string | null;
  foto_capturada_en: string | null;
  reportado_por: string;
  estado: EstadoReporte;
  /** Sugerencia de QVAC: orienta, no decide. El estado lo cambia el funcionario. */
  severidad_ia: Nivel | null;
  analisis_ia: string | null;
  creado_en: string;
}

export interface ResumenReportes {
  total: number;
  pendientes: number;
  en_revision: number;
  verificados: number;
  criticos_altos: number;
}

export interface ListaReportes {
  reportes: ReporteCiudadano[];
  resumen: ResumenReportes;
}

export interface InformeQvac {
  resumen: string;
  modelo: string;
  total_analizados: number;
}

// ---- Alertas propuestas (lluvia sobre umbral). El sistema propone; admin/funcionario deciden si se envía.
export interface AlertaPropuesta {
  id_propuesta: number;
  id_zona: string;
  nombre_zona: string;
  motivo: string;
  titulo: string;
  mensaje: string;
  lluvia_mm: number | null;
  umbral_mm_h: number | null;
  estado: 'pendiente' | 'enviada' | 'descartada';
  id_notificacion: number | null;
  creado_en: string;
  resuelta_en: string | null;
}
