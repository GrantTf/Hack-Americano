import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { FeatureCollection, FiltrosMapaInmuebles } from '@territorio/shared';
import { api, obtenerMapaHexagonos } from '@/api';
import { BadgeNivel } from '@/components/BadgeNivel';
import { FranjaInstitucional } from '@/components/FranjaInstitucional';
import { MapaTerritorio } from '@/components/MapaTerritorio';
import { useSesion } from '@/context/SesionContext';
import { FUENTES, tema } from '@/tema';

export default function MapaScreen() {
  const { tienePermiso } = useSesion();
  const puedeVerInmuebles = tienePermiso('inmuebles:leer');

  const [zonasGeo, setZonasGeo] = useState<FeatureCollection | null>(null);
  const [hexagonosGeo, setHexagonosGeo] = useState<FeatureCollection | null>(null);
  const [estacionesGeo, setEstacionesGeo] = useState<FeatureCollection | null>(null);
  const [inmueblesGeo, setInmueblesGeo] = useState<FeatureCollection | null>(null);
  const [mostrarHexagonos, setMostrarHexagonos] = useState(false);
  const [mostrarEstaciones, setMostrarEstaciones] = useState(true);
  const [soloCriticoAlto, setSoloCriticoAlto] = useState(false);
  const [soloConstruccionNueva, setSoloConstruccionNueva] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let activo = true;

    async function cargarCapas() {
      try {
        const [capasZonas, capasHexagonos, capasEstaciones] = await Promise.all([
          puedeVerInmuebles ? api.mapaZonas() : api.mapaPublico(),
          obtenerMapaHexagonos(puedeVerInmuebles ? 9 : 8),
          api.mapaEstaciones(),
        ]);

        if (!activo) return;
        setError(null);
        setZonasGeo(capasZonas);
        setHexagonosGeo(capasHexagonos);
        setEstacionesGeo(capasEstaciones);

        if (puedeVerInmuebles) {
          const filtros: FiltrosMapaInmuebles = {};
          if (soloCriticoAlto) filtros.nivel = ['critico', 'alto'];
          if (soloConstruccionNueva) filtros.construccion_nueva = true;
          const capasInmuebles = await api.mapaInmuebles(filtros);
          if (!activo) return;
          setInmueblesGeo(capasInmuebles);
        } else {
          setInmueblesGeo(null);
        }
      } catch (err) {
        if (!activo) return;
        setError((err as Error).message || 'No se pudieron cargar las capas del mapa.');
      } finally {
        if (activo) setCargando(false);
      }
    }

    void cargarCapas();
    return () => {
      activo = false;
    };
  }, [puedeVerInmuebles, soloCriticoAlto, soloConstruccionNueva]);

  return (
    <View style={styles.root}>
      <View style={styles.barraControles}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <Pressable
            style={[styles.chip, mostrarHexagonos && styles.chipActivo]}
            onPress={() => setMostrarHexagonos((v) => !v)}
          >
            <Text style={[styles.chipTexto, mostrarHexagonos && styles.chipTextoActivo]}>
              Hexágonos H3 (res 8)
            </Text>
          </Pressable>

          <Pressable
            style={[styles.chip, mostrarEstaciones && styles.chipActivo]}
            onPress={() => setMostrarEstaciones((v) => !v)}
          >
            <Text style={[styles.chipTexto, mostrarEstaciones && styles.chipTextoActivo]}>
              Estaciones de lluvia
            </Text>
          </Pressable>

          {puedeVerInmuebles ? (
            <>
              <Pressable
                style={[styles.chip, soloCriticoAlto && styles.chipActivo]}
                onPress={() => setSoloCriticoAlto((v) => !v)}
              >
                <Text style={[styles.chipTexto, soloCriticoAlto && styles.chipTextoActivo]}>
                  Solo Crítico / Alto
                </Text>
              </Pressable>

              <Pressable
                style={[styles.chip, soloConstruccionNueva && styles.chipActivo]}
                onPress={() => setSoloConstruccionNueva((v) => !v)}
              >
                <Text style={[styles.chipTexto, soloConstruccionNueva && styles.chipTextoActivo]}>
                  Construcción nueva
                </Text>
              </Pressable>
            </>
          ) : null}
        </ScrollView>
      </View>

      <View style={styles.contenedorMapa}>
        <MapaTerritorio
          zonasGeo={zonasGeo}
          hexagonosGeo={hexagonosGeo}
          estacionesGeo={estacionesGeo}
          inmueblesGeo={inmueblesGeo}
          mostrarHexagonos={mostrarHexagonos}
          mostrarEstaciones={mostrarEstaciones}
          puedeVerInmuebles={puedeVerInmuebles}
        />

        {cargando ? (
          <View style={styles.overlayCargando}>
            <ActivityIndicator size="small" color={tema.marca.azul} />
            <Text style={styles.overlayTexto}>Cargando capas...</Text>
          </View>
        ) : null}

        {error ? (
          <View style={styles.overlayError}>
            <Text style={styles.overlayErrorTexto}>{error}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.leyenda}>
        <Text style={styles.leyendaTitulo}>
          {puedeVerInmuebles
            ? 'Vista operativa · Zonas e inmuebles'
            : 'Vista pública · Zonas agregadas (Ley 1581)'}
        </Text>
        <View style={styles.leyendaBadges}>
          <BadgeNivel nivel="bajo" />
          <BadgeNivel nivel="medio" />
          <BadgeNivel nivel="alto" />
          <BadgeNivel nivel="critico" />
        </View>
      </View>
      <FranjaInstitucional />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: tema.marca.blanco },
  barraControles: {
    backgroundColor: tema.marca.blanco,
    borderBottomWidth: 1,
    borderBottomColor: tema.marca.grisClaro,
    paddingVertical: 8,
  },
  chips: { paddingHorizontal: 12, gap: 8 },
  chip: {
    borderRadius: tema.radio.sm,
    borderWidth: 1,
    borderColor: tema.marca.azul,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: tema.marca.blanco,
  },
  chipActivo: { backgroundColor: tema.marca.azul },
  chipTexto: { fontFamily: FUENTES.semibold, fontSize: 13, color: tema.marca.azul },
  chipTextoActivo: { color: tema.marca.blanco },
  contenedorMapa: { flex: 1 },
  overlayCargando: {
    position: 'absolute',
    top: 12,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: tema.marca.blanco,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: tema.radio.md,
    borderWidth: 1,
    borderColor: tema.marca.grisClaro,
  },
  overlayTexto: { fontFamily: FUENTES.semibold, fontSize: 13, color: tema.marca.azul },
  overlayError: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    right: 12,
    backgroundColor: tema.marca.blanco,
    borderColor: tema.riesgo.critico,
    borderWidth: 1,
    borderRadius: tema.radio.md,
    padding: 10,
  },
  overlayErrorTexto: { fontFamily: FUENTES.semibold, fontSize: 13, color: tema.riesgo.critico },
  leyenda: {
    backgroundColor: tema.marca.blanco,
    borderTopWidth: 1,
    borderTopColor: tema.marca.grisClaro,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  leyendaTitulo: {
    fontFamily: FUENTES.bold,
    fontSize: 13,
    color: tema.marca.azul,
    marginBottom: 8,
  },
  leyendaBadges: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
});
