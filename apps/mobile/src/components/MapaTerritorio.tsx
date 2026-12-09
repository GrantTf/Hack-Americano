import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { FeatureCollection } from '@territorio/shared';
import { FUENTES, tema } from '@/tema';

export interface MapaTerritorioProps {
  zonasGeo: FeatureCollection | null;
  hexagonosGeo: FeatureCollection | null;
  estacionesGeo: FeatureCollection | null;
  inmueblesGeo: FeatureCollection | null;
  mostrarHexagonos: boolean;
  mostrarEstaciones: boolean;
  puedeVerInmuebles: boolean;
}

/**
 * Fallback para Web / SSR de Expo Router (`react-native-maps` solo corre en Android/iOS nativo).
 */
export function MapaTerritorio({
  zonasGeo,
  hexagonosGeo,
  estacionesGeo,
  inmueblesGeo,
  mostrarHexagonos,
  mostrarEstaciones,
  puedeVerInmuebles,
}: MapaTerritorioProps) {
  const zonas = (zonasGeo?.features ?? []).filter(
    (f) => (f.properties as Record<string, unknown>)?.elemento !== 'cauce',
  );
  const hexagonos = hexagonosGeo?.features ?? [];
  const estaciones = estacionesGeo?.features ?? [];
  const inmuebles = inmueblesGeo?.features ?? [];

  return (
    <ScrollView contentContainerStyle={styles.contenedor}>
      <View style={styles.aviso}>
        <Text style={styles.avisoTitulo}>Vista previa web del mapa</Text>
        <Text style={styles.avisoTexto}>
          El mapa interactivo nativo (`react-native-maps`) se visualiza en Android e iOS (Expo Go o
          development build). Aquí tienes el resumen de las capas cargadas:
        </Text>
      </View>

      {mostrarHexagonos ? (
        <View style={styles.tarjeta}>
          <Text style={styles.tarjetaTitulo}>Hexágonos H3 res 8 ({hexagonos.length})</Text>
          {hexagonos.slice(0, 8).map((h, idx) => {
            const p = (h.properties ?? {}) as Record<string, unknown>;
            return (
              <Text key={idx} style={styles.item}>
                • {String(p.celda ?? '')} — {String(p.inmuebles ?? 0)} inmuebles · prom.{' '}
                {String(p.puntaje_promedio ?? 0)} ({String(p.nivel_predominante ?? 'bajo')})
              </Text>
            );
          })}
        </View>
      ) : (
        <View style={styles.tarjeta}>
          <Text style={styles.tarjetaTitulo}>Zonas cargadas ({zonas.length})</Text>
          {zonas.slice(0, 8).map((z, idx) => {
            const p = (z.properties ?? {}) as Record<string, unknown>;
            return (
              <Text key={idx} style={styles.item}>
                • {String(p.id_zona ?? '')} — {String(p.nombre_zona ?? '')} (
                {String(p.nivel_predominante ?? p.nivel_amenaza ?? 'N/A')})
              </Text>
            );
          })}
        </View>
      )}

      {mostrarEstaciones ? (
        <View style={styles.tarjeta}>
          <Text style={styles.tarjetaTitulo}>Estaciones de lluvia ({estaciones.length})</Text>
          {estaciones.map((e, idx) => {
            const p = (e.properties ?? {}) as Record<string, unknown>;
            return (
              <Text key={idx} style={styles.item}>
                • {String(p.nombre ?? p.id_estacion ?? '')}: {String(p.lluvia_ultima_hora_mm ?? 0)}{' '}
                mm (última hora)
              </Text>
            );
          })}
        </View>
      ) : null}

      {puedeVerInmuebles ? (
        <View style={styles.tarjeta}>
          <Text style={styles.tarjetaTitulo}>Inmuebles priorizados ({inmuebles.length})</Text>
          <Text style={styles.item}>
            Capa operativa activa con permiso `inmuebles:leer`.
          </Text>
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenedor: { padding: 16, gap: 12 },
  aviso: {
    backgroundColor: tema.marca.azul,
    borderRadius: tema.radio.md,
    padding: 14,
  },
  avisoTitulo: {
    fontFamily: FUENTES.bold,
    fontSize: 16,
    color: tema.marca.blanco,
    marginBottom: 4,
  },
  avisoTexto: {
    fontFamily: FUENTES.regular,
    fontSize: 14,
    color: tema.marca.blanco,
    lineHeight: 20,
  },
  tarjeta: {
    borderWidth: 1,
    borderColor: tema.marca.grisClaro,
    borderRadius: tema.radio.md,
    padding: 14,
    backgroundColor: tema.marca.blanco,
  },
  tarjetaTitulo: {
    fontFamily: FUENTES.bold,
    fontSize: 15,
    color: tema.marca.azul,
    marginBottom: 6,
  },
  item: {
    fontFamily: FUENTES.regular,
    fontSize: 14,
    color: tema.marca.gris,
    marginBottom: 4,
  },
});
