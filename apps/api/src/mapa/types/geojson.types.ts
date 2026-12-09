import type { Nivel, TipoAmenaza } from '@territorio/shared';

export type GeoJsonGeometryType =
  | 'Point'
  | 'MultiPoint'
  | 'LineString'
  | 'MultiLineString'
  | 'Polygon'
  | 'MultiPolygon'
  | 'GeometryCollection';

export interface GeoJsonGeometry {
  type: GeoJsonGeometryType;
  coordinates?: unknown;
  geometries?: GeoJsonGeometry[];
}

export interface GeoJsonFeature<P extends Record<string, unknown>> {
  type: 'Feature';
  geometry: GeoJsonGeometry;
  properties: P;
}

export interface GeoJsonFeatureCollection<P extends Record<string, unknown>> {
  type: 'FeatureCollection';
  features: GeoJsonFeature<P>[];
}

export interface ZonaMapaProperties extends Record<string, unknown> {
  id_zona: string;
  nombre_zona: string;
  tipo_amenaza: TipoAmenaza;
  elemento: 'zona' | 'cauce';
  nivel_amenaza: string | null;
}

export interface InmuebleMapaProperties extends Record<string, unknown> {
  id_inmueble: string;
  puntaje: number;
  nivel: Nivel;
  tipo_amenaza: TipoAmenaza;
  id_zona: string;
  alerta_construccion_nueva: boolean;
}

export interface EstacionMapaProperties extends Record<string, unknown> {
  id_estacion: string;
  nombre: string;
  zonas_cubiertas: string[];
  lluvia_ultima_hora_mm: number;
}

export interface PublicoMapaProperties extends Record<string, unknown> {
  id_zona: string;
  nombre_zona: string;
  tipo_amenaza: TipoAmenaza;
  nivel_amenaza: string | null;
  inmuebles: number;
  puntaje_promedio: number;
  nivel_predominante: Nivel;
}

export interface HexagonoRiesgoProperties extends Record<string, unknown> {
  celda: string;
  resolucion: number;
  inmuebles: number;
  puntaje_promedio: number;
  nivel_predominante: Nivel;
  personas_expuestas: number;
  eventos_historicos: number;
  es_centro?: boolean;
}

export interface ResumenOtrosHexagonos {
  celdas: number;
  inmuebles: number;
  puntaje_promedio: number;
  personas_expuestas: number;
  eventos_historicos: number;
  nivel_predominante: Nivel;
}

export interface HexagonosFeatureCollection
  extends GeoJsonFeatureCollection<HexagonoRiesgoProperties> {
  otros?: ResumenOtrosHexagonos | null;
}
