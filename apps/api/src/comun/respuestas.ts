// Clases solo para Swagger: describen las respuestas de api.md (los tipos reales están en @territorio/shared).
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

const NIVELES = ['bajo', 'medio', 'alto', 'critico'];
const AMENAZAS = ['inundacion', 'deslizamiento', 'incendio_forestal'];
const ROLES = ['ciudadano', 'funcionario', 'admin'];

export class ErrorRespuesta {
  @ApiProperty({ example: 'Sin permiso' }) error: string;
  @ApiProperty({ enum: ['NO_AUTORIZADO', 'NO_ENCONTRADO', 'INVALIDO'] }) codigo: string;
}

export class Salud { @ApiProperty({ example: true }) ok: boolean }

export class PorNivel {
  @ApiProperty() bajo: number;
  @ApiProperty() medio: number;
  @ApiProperty() alto: number;
  @ApiProperty() critico: number;
}

export class UsuarioSesion {
  @ApiProperty() id: number;
  @ApiProperty() nombre: string;
  @ApiProperty({ enum: ROLES }) rol: string;
}
export class RespuestaLogin {
  @ApiProperty({ description: 'JWT de 8 h' }) token: string;
  @ApiProperty({ type: UsuarioSesion }) usuario: UsuarioSesion;
}

export class Perfil {
  @ApiProperty() id: number;
  @ApiProperty() email: string;
  @ApiProperty({ nullable: true }) nombre: string;
  @ApiProperty({ enum: ROLES }) rol: string;
  @ApiProperty({ nullable: true }) id_hogar: string;
  @ApiProperty({ type: [String] }) zonas: string[];
  @ApiProperty() acepta_notificaciones: boolean;
}
export class UsuarioAdmin extends Perfil {
  @ApiProperty() activo: boolean;
  @ApiProperty() creado_en: string;
}
export class PaginaUsuarios {
  @ApiProperty({ type: [UsuarioAdmin] }) datos: UsuarioAdmin[];
  @ApiProperty() total: number;
  @ApiProperty() pagina: number;
  @ApiProperty() por_pagina: number;
}

export class Factor {
  @ApiProperty() variable: string;
  @ApiProperty({ nullable: true, oneOf: [{ type: 'string' }, { type: 'number' }] }) valor: string | number | null;
  @ApiProperty() puntos: number;
  @ApiProperty() max: number;
  @ApiPropertyOptional() imputado?: boolean;
}
export class Explicacion {
  @ApiProperty() amenaza: number;
  @ApiProperty() fisica: number;
  @ApiProperty() social: number;
  @ApiProperty({ type: [Factor] }) detalle: Factor[];
  @ApiProperty() texto: string;
}

export class InmuebleResumen {
  @ApiProperty({ example: 'INM-00001' }) id_inmueble: string;
  @ApiProperty() barrio: string;
  @ApiProperty() id_zona: string;
  @ApiProperty({ enum: AMENAZAS }) tipo_amenaza: string;
  @ApiProperty() lat: number;
  @ApiProperty() lon: number;
  @ApiProperty() puntaje: number;
  @ApiProperty({ enum: NIVELES }) nivel: string;
  @ApiProperty() num_personas: number;
  @ApiProperty() alerta_construccion_nueva: boolean;
}
export class PaginaInmuebles {
  @ApiProperty({ type: [InmuebleResumen] }) datos: InmuebleResumen[];
  @ApiProperty() total: number;
  @ApiProperty() pagina: number;
  @ApiProperty() por_pagina: number;
}
export class HogarResumen {
  @ApiProperty() id_hogar: string;
  @ApiProperty() num_personas: number;
  @ApiProperty() acepta_notificaciones: boolean;
  @ApiProperty() canal_contacto_preferido: string;
}
export class InmuebleDetalle extends InmuebleResumen {
  @ApiProperty() direccion_aprox: string;
  @ApiProperty({ nullable: true }) material_predominante: string;
  @ApiProperty({ nullable: true }) estado_estructural: string;
  @ApiProperty() tipo_ocupacion: string;
  @ApiProperty() anio_construccion_aprox: number;
  @ApiProperty({ type: Explicacion }) explicacion: Explicacion;
  @ApiProperty({ type: [HogarResumen] }) hogares: HogarResumen[];
}

export class Zona {
  @ApiProperty() id_zona: string;
  @ApiProperty() nombre_zona: string;
  @ApiProperty({ enum: AMENAZAS }) tipo_amenaza: string;
  @ApiProperty({ nullable: true }) umbral_lluvia_mm_h: number;
  @ApiProperty() inmuebles: number;
  @ApiProperty() puntaje_promedio: number;
  @ApiProperty({ type: PorNivel }) por_nivel: PorNivel;
}

export class MiHogar {
  @ApiProperty({ enum: NIVELES }) nivel: string;
  @ApiProperty() puntaje: number;
  @ApiProperty({ type: Explicacion }) explicacion: Explicacion;
  @ApiProperty({ type: [String] }) que_hacer: string[];
  @ApiProperty({ type: Zona }) zona: Zona;
}

export class AccionPlan {
  @ApiProperty() id_plan: number;
  @ApiProperty({ enum: ['mitigar', 'reubicar', 'vigilar', 'comunicar'] }) accion: string;
  @ApiProperty() descripcion: string;
  @ApiProperty() orden_prioridad: number;
  @ApiProperty({ nullable: true }) intervencion: string;
  @ApiProperty({ nullable: true }) cantidad: number;
  @ApiProperty({ nullable: true }) costo_estimado_cop: number;
  @ApiProperty({ nullable: true }) inmuebles_objetivo: number;
  @ApiProperty({ nullable: true }) meta_reduccion_pct: number;
  @ApiProperty({ nullable: true }) indicador: string;
}
export class ComparacionPlan {
  @ApiProperty() mitigar_cop: number;
  @ApiProperty() reubicar_cop: number;
}
export class PlanZona {
  @ApiProperty({ type: Zona }) zona: Zona;
  @ApiProperty({ type: [AccionPlan] }) acciones: AccionPlan[];
  @ApiProperty() costo_total_cop: number;
  @ApiProperty({ type: ComparacionPlan }) comparacion: ComparacionPlan;
}

export class ResumenPorZona {
  @ApiProperty({ description: '"otros" agrupa zonas con menos de 5 inmuebles' }) id_zona: string;
  @ApiProperty() nombre_zona: string;
  @ApiProperty() inmuebles: number;
  @ApiProperty({ type: PorNivel }) por_nivel: PorNivel;
}
export class PublicoResumen {
  @ApiProperty() inmuebles: number;
  @ApiProperty() personas_expuestas: number;
  @ApiProperty({ type: PorNivel }) por_nivel: PorNivel;
  @ApiProperty({ type: [ResumenPorZona] }) por_zona: ResumenPorZona[];
}
export class ImpactoTotal {
  @ApiProperty() inmuebles: number;
  @ApiProperty() personas: number;
  @ApiProperty() puntaje_antes: number;
  @ApiProperty({ description: 'Promedio de los inmuebles que siguen en sitio' }) puntaje_despues: number;
  @ApiProperty() criticos_antes: number;
  @ApiProperty() criticos_despues: number;
  @ApiProperty() altos_antes: number;
  @ApiProperty() altos_despues: number;
  @ApiProperty() reubicados: number;
  @ApiProperty() personas_reubicadas: number;
  @ApiProperty({ description: 'Reubicados o que bajan al menos un nivel' }) inmuebles_bajan_nivel: number;
  @ApiProperty() personas_bajan_nivel: number;
  @ApiProperty() personas_critico_alto_antes: number;
  @ApiProperty() personas_critico_alto_despues: number;
  @ApiProperty() costo_cop: number;
}
export class ImpactoZona extends ImpactoTotal {
  @ApiProperty() id_zona: string;
  @ApiProperty() nombre_zona: string;
  @ApiProperty({ enum: ['inundacion', 'deslizamiento', 'incendio_forestal'] }) tipo_amenaza: string;
}
export class ImpactoTotalConCosto extends ImpactoTotal {
  @ApiProperty({ nullable: true, type: Number }) costo_por_persona_protegida_cop: number | null;
}
export class ImpactoPlan {
  @ApiProperty() metodo: string;
  @ApiProperty({ type: ImpactoTotalConCosto }) total: ImpactoTotalConCosto;
  @ApiProperty({ type: [ImpactoZona] }) por_zona: ImpactoZona[];
}
export class ResumenPorBarrio {
  @ApiProperty({ description: '"otros" agrupa barrios con menos de 5 inmuebles' }) barrio: string;
  @ApiProperty() inmuebles: number;
  @ApiProperty({ type: PorNivel }) por_nivel: PorNivel;
}
export class PublicoBarrios {
  @ApiProperty() inmuebles: number;
  @ApiProperty() personas_expuestas: number;
  @ApiProperty({ type: PorNivel }) por_nivel: PorNivel;
  @ApiProperty({ type: [ResumenPorBarrio] }) por_barrio: ResumenPorBarrio[];
}
export class Alerta {
  @ApiProperty() id_notificacion: number;
  @ApiProperty() id_zona: string;
  @ApiProperty() titulo: string;
  @ApiProperty() mensaje: string;
  @ApiProperty() creado_en: string;
}

export class Notificacion {
  @ApiProperty() id_notificacion: number;
  @ApiProperty({ enum: ['zona', 'hogar'] }) tipo: string;
  @ApiProperty({ enum: ['push', 'whatsapp', 'sms', 'llamada', 'visita'] }) canal: string;
  @ApiProperty({ nullable: true }) id_zona: string;
  @ApiProperty({ nullable: true }) id_hogar: string;
  @ApiProperty() motivo: string;
  @ApiProperty() titulo: string;
  @ApiProperty() mensaje: string;
  @ApiProperty({ enum: ['enviada', 'simulada', 'fallida', 'bloqueada_sin_consentimiento'] }) estado: string;
  @ApiProperty() creado_en: string;
}
export class DispositivoRegistrado {
  @ApiProperty({ example: true }) ok: boolean;
  @ApiProperty({ type: [String] }) zonas: string[];
  @ApiProperty({ enum: ['activo', 'simulado'] }) push: string;
}
export class Ok { @ApiProperty({ example: true }) ok: boolean }
export class ResultadoRevision {
  @ApiProperty({ type: [String], description: 'Zonas que recibieron alerta (vacío: ahora toda alerta automática espera aprobación)' }) alertadas: string[];
  @ApiProperty({ type: [String], description: 'Zonas con alerta propuesta que espera la decisión de una persona' }) propuestas: string[];
}
export class ResultadoSimulacion extends ResultadoRevision {
  @ApiProperty({ nullable: true }) umbral_lluvia_mm_h: number;
  @ApiProperty() lluvia_mm: number;
}
