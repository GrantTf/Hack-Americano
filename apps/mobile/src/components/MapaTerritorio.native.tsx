import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, { type LatLng, Marker, Polygon, Polyline, type Region } from 'react-native-maps';
import type { Feature, FeatureCollection, Nivel } from '@territorio/shared';
import { colorConOpacidad, colorDeNivelAmenaza, ETIQUETA_NIVEL, tema } from '@/tema';

export interface MapaTerritorioProps {
  zonasGeo: FeatureCollection | null;
  hexagonosGeo: FeatureCollection | null;
  estacionesGeo: FeatureCollection | null;
  inmueblesGeo: FeatureCollection | null;
  mostrarHexagonos: boolean;
  mostrarEstaciones: boolean;
  puedeVerInmuebles: boolean;
}

const REGION_INICIAL: Region = {
  latitude: 10.99,
  longitude: -74.81,
  latitudeDelta: 0.14,
  longitudeDelta: 0.14,
};

function extraerPoligonos(geometry: Feature['geometry']): LatLng[][] {
  if (!geometry) return [];
  if (geometry.type === 'Polygon') {
    const coords = geometry.coordinates as [number, number][][];
    const anillo = coords?.[0] ?? [];
    return [anillo.map(([lon, lat]) => ({ latitude: lat, longitude: lon }))];
  }
  if (geometry.type === 'MultiPolygon') {
    const polys = geometry.coordinates as [number, number][][][];
    return (polys ?? []).map((poly) =>
      (poly[0] ?? []).map(([lon, lat]) => ({ latitude: lat, longitude: lon })),
    );
  }
  return [];
}

function extraerLineas(geometry: Feature['geometry']): LatLng[][] {
  if (!geometry) return [];
  if (geometry.type === 'LineString') {
    const coords = geometry.coordinates as [number, number][];
    return [(coords ?? []).map(([lon, lat]) => ({ latitude: lat, longitude: lon }))];
  }
  if (geometry.type === 'MultiLineString') {
    const lines = geometry.coordinates as [number, number][][];
    return (lines ?? []).map((linea) =>
      linea.map(([lon, lat]) => ({ latitude: lat, longitude: lon })),
    );
  }
  return [];
}

export function MapaTerritorio({
  zonasGeo,
  hexagonosGeo,
  estacionesGeo,
  inmueblesGeo,
  mostrarHexagonos,
  mostrarEstaciones,
  puedeVerInmuebles,
}: MapaTerritorioProps) {
  const { poligonos, cauces } = useMemo(() => {
    const polys: { key: string; coords: LatLng[]; color: string }[] = [];
    const lines: { key: string; coords: LatLng[] }[] = [];

    for (const [idx, feat] of (zonasGeo?.features ?? []).entries()) {
      const props = (feat.properties ?? {}) as Record<string, unknown>;
      if (props.elemento === 'cauce' || feat.geometry?.type.includes('LineString')) {
        extraerLineas(feat.geometry).forEach((coords, i) => {
          if (coords.length >= 2) {
            lines.push({ key: `cauce-${idx}-${i}`, coords });
          }
        });
      } else {
        const nivelBase = String(props.nivel_predominante ?? props.nivel_amenaza ?? 'bajo');
        const color = colorDeNivelAmenaza(nivelBase);
        extraerPoligonos(feat.geometry).forEach((coords, i) => {
          if (coords.length >= 3) {
            polys.push({ key: `zona-${idx}-${i}`, coords, color });
          }
        });
      }
    }

    return { poligonos: polys, cauces: lines };
  }, [zonasGeo]);

  const poligonosHex = useMemo(() => {
    if (!mostrarHexagonos) return [];
    const items: { key: string; coords: LatLng[]; color: string }[] = [];

    for (const [idx, feat] of (hexagonosGeo?.features ?? []).entries()) {
      const props = (feat.properties ?? {}) as Record<string, unknown>;
      const color = colorDeNivelAmenaza(String(props.nivel_predominante ?? 'bajo'));
      extraerPoligonos(feat.geometry).forEach((coords, i) => {
        if (coords.length >= 3) {
          items.push({ key: `hex-${String(props.celda ?? idx)}-${i}`, coords, color });
        }
      });
    }

    return items;
  }, [hexagonosGeo, mostrarHexagonos]);

  return (
    <View style={styles.contenedor}>
      <MapView style={styles.mapa} initialRegion={REGION_INICIAL} mapType="standard">
        {!mostrarHexagonos &&
          poligonos.map((p) => (
            <Polygon
              key={p.key}
              coordinates={p.coords}
              fillColor={colorConOpacidad(p.color, 0.35)}
              strokeColor={p.color}
              strokeWidth={2}
            />
          ))}

        {mostrarHexagonos &&
          poligonosHex.map((h) => (
            <Polygon
              key={h.key}
              coordinates={h.coords}
              fillColor={colorConOpacidad(h.color, 0.35)}
              strokeColor={h.color}
              strokeWidth={2}
            />
          ))}

        {cauces.map((c) => (
          <Polyline
            key={c.key}
            coordinates={c.coords}
            strokeColor={tema.marca.azul}
            strokeWidth={3}
          />
        ))}

        {mostrarEstaciones &&
          (estacionesGeo?.features ?? []).map((est, idx) => {
            const coords = est.geometry?.coordinates as [number, number] | undefined;
            const lon = coords?.[0];
            const lat = coords?.[1];
            if (typeof lat !== 'number' || typeof lon !== 'number') return null;
            const props = (est.properties ?? {}) as Record<string, unknown>;
            return (
              <Marker
                key={`est-${String(props.id_estacion ?? idx)}`}
                coordinate={{ latitude: lat, longitude: lon }}
                pinColor={tema.marca.azul}
                title={`Estación ${String(props.nombre ?? props.id_estacion ?? '')}`}
                description={`Lluvia última hora: ${String(props.lluvia_ultima_hora_mm ?? 0)} mm`}
              />
            );
          })}

        {puedeVerInmuebles &&
          (inmueblesGeo?.features ?? []).map((inm, idx) => {
            const coords = inm.geometry?.coordinates as [number, number] | undefined;
            const lon = coords?.[0];
            const lat = coords?.[1];
            if (typeof lat !== 'number' || typeof lon !== 'number') return null;
            const props = (inm.properties ?? {}) as Record<string, unknown>;
            const nivel = (props.nivel ?? 'bajo') as Nivel;
            return (
              <Marker
                key={`inm-${String(props.id_inmueble ?? idx)}`}
                coordinate={{ latitude: lat, longitude: lon }}
                pinColor={tema.riesgo[nivel]}
                title={`${String(props.id_inmueble ?? '')} · ${ETIQUETA_NIVEL[nivel]}`}
                description={`Puntaje: ${String(props.puntaje ?? 0)}/100 · Zona ${String(props.id_zona ?? '')}`}
              />
            );
          })}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1 },
  mapa: { flex: 1 },
});
