import React, { useCallback, useEffect, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import type { ImpactoPlan as Impacto, PublicoResumen, Zona } from '@territorio/shared';
import { api, estaUsandoMock } from '@/api';
import { ImpactoPlan } from '@/components/ImpactoPlan';
import { FranjaInstitucional } from '@/components/FranjaInstitucional';
import { SeccionInicio } from '@/components/SeccionInicio';
import { TarjetaCifra } from '@/components/TarjetaCifra';
import { useSesion } from '@/context/SesionContext';
import {
  CONTENEDOR,
  FUENTES,
  formatearNumero,
  tema,
} from '@/tema';

export default function InicioScreen() {
  const { usuario, rol, zonasSeleccionadas } = useSesion();
  const [zonas, setZonas] = useState<Zona[]>([]);
  const [refrescando, setRefrescando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resumen, setResumen] = useState<PublicoResumen | null>(null);
  const [impacto, setImpacto] = useState<Impacto | null>(null);

  const cargarZonas = useCallback(async () => {
    try {
      setError(null);
      const [data, res, imp] = await Promise.all([
        api.zonas(),
        api.publicoResumen().catch(() => null),
        api.publicoImpacto().catch(() => null),
      ]);
      setZonas(data);
      setResumen(res);
      setImpacto(imp);
    } catch (err) {
      setError((err as Error).message || 'No fue posible cargar las zonas.');
    } finally {
      setRefrescando(false);
    }
  }, []);

  useEffect(() => {
    let activo = true;
    Promise.all([
      api.zonas(),
      api.publicoResumen().catch(() => null),
      api.publicoImpacto().catch(() => null),
    ])
      .then(([data, res, imp]) => {
        if (!activo) return;
        setError(null);
        setZonas(data);
        setResumen(res);
        setImpacto(imp);
      })
      .catch((err) => {
        if (!activo) return;
        setError((err as Error).message || 'No fue posible cargar las zonas.');
      });
    return () => {
      activo = false;
    };
  }, []);

  const totalInmuebles = zonas.reduce((acc, z) => acc + (z.inmuebles ?? 0), 0);
  const totalPersonas = resumen?.personas_expuestas ?? null;

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.contenido}
        refreshControl={
          <RefreshControl
            refreshing={refrescando}
            onRefresh={() => {
              setRefrescando(true);
              cargarZonas();
            }}
            tintColor={tema.marca.azul}
          />
        }
      >
        <View style={styles.hero}>
          <Text style={styles.heroEtiqueta}>
            Proyecto UNGRD · Ley 1523 de 2012
          </Text>
          <Text style={styles.heroTitulo}>
            {usuario ? `Hola, ${usuario.nombre}` : 'Prevención del riesgo en tu zona'}
          </Text>
          <Text style={styles.heroSubtitulo}>
            Consulta el mapa y recibe alertas tempranas por lluvia o eventos. Elige tus zonas de
            interés en la pestaña Cuenta.
          </Text>
          {estaUsandoMock ? (
            <View style={styles.pillMock}>
              <Text style={styles.pillMockTexto}>Modo demostración (datos locales)</Text>
            </View>
          ) : null}
        </View>

        {!usuario ? <SeccionInicio /> : null}

        {error ? (
          <View style={[styles.cajaError, styles.separado]}>
            <Text style={styles.cajaErrorTexto}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.filaCifras}>
          <TarjetaCifra
            cifra={formatearNumero(resumen?.inmuebles ?? totalInmuebles)}
            etiqueta="Inmuebles evaluados"
            subetiqueta={`En ${zonas.length} zonas`}
          />
          {totalPersonas !== null ? (
            <TarjetaCifra cifra={formatearNumero(totalPersonas)} etiqueta="Personas expuestas" />
          ) : null}
          {resumen ? (
            <>
              <TarjetaCifra
                cifra={formatearNumero(resumen.por_nivel.critico)}
                etiqueta="Riesgo crítico"
                subetiqueta="Puntaje 80–100"
              />
              <TarjetaCifra
                cifra={formatearNumero(resumen.por_nivel.alto)}
                etiqueta="Riesgo alto"
                subetiqueta="Puntaje 60–79"
              />
            </>
          ) : null}
          <Pressable
            onPress={() => router.push('/cuenta')}
            accessibilityRole="button"
            style={styles.cifraPresionable}
          >
            <TarjetaCifra
              cifra={zonasSeleccionadas.length}
              etiqueta="Tus zonas activas"
              subetiqueta="Cámbialas en Cuenta"
            />
          </Pressable>
        </View>

        <View style={styles.bloqueAcciones}>
          <Pressable style={styles.botonPrimario} onPress={() => router.push('/mapa')}>
            <Text style={styles.botonPrimarioTexto}>
              {rol === 'funcionario' || rol === 'admin'
                ? 'Abrir mapa operativo'
                : 'Ver mapa de zonas'}
            </Text>
          </Pressable>

          <Pressable style={styles.botonSecundario} onPress={() => router.push('/barrios')}>
            <Text style={styles.botonSecundarioTexto}>Ver riesgo por barrio →</Text>
          </Pressable>

          {!usuario ? (
            <Pressable style={styles.botonSecundario} onPress={() => router.push('/reportar')}>
              <Text style={styles.botonSecundarioTexto}>Reportar una emergencia →</Text>
            </Pressable>
          ) : null}

        </View>

        {impacto ? <ImpactoPlan impacto={impacto} /> : null}

      </ScrollView>
      <FranjaInstitucional />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: tema.marca.blanco },
  contenido: CONTENEDOR,
  hero: {
    backgroundColor: tema.marca.azul,
    borderRadius: tema.radio.lg,
    padding: 18,
    marginBottom: 16,
  },
  heroEtiqueta: {
    fontFamily: FUENTES.bold,
    fontSize: 12,
    color: tema.marca.amarillo,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  heroTitulo: {
    fontFamily: FUENTES.black,
    fontSize: 22,
    color: tema.marca.blanco,
    marginBottom: 6,
  },
  heroSubtitulo: {
    fontFamily: FUENTES.regular,
    fontSize: 15,
    color: tema.marca.blanco,
    lineHeight: 21,
  },
  pillMock: {
    marginTop: 10,
    alignSelf: 'flex-start',
    backgroundColor: tema.marca.amarillo,
    borderRadius: tema.radio.sm,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  pillMockTexto: { fontFamily: FUENTES.bold, fontSize: 12, color: tema.marca.azul },
  cifraPresionable: { flexGrow: 1, flexBasis: 150, flexDirection: 'row' },
  separado: { marginBottom: 16 },
  filaCifras: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
  bloqueAcciones: { gap: 10, marginBottom: 20 },
  botonPrimario: {
    backgroundColor: tema.marca.azul,
    borderRadius: tema.radio.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  botonPrimarioTexto: { fontFamily: FUENTES.semibold, fontSize: 15, color: tema.marca.blanco },
  botonSecundario: {
    borderWidth: 2,
    borderColor: tema.marca.azul,
    borderRadius: tema.radio.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  botonSecundarioTexto: { fontFamily: FUENTES.bold, fontSize: 15, color: tema.marca.azul },
  cajaError: {
    borderRadius: tema.radio.md,
    borderWidth: 1,
    borderColor: tema.riesgo.critico,
    padding: 12,
  },
  cajaErrorTexto: { fontFamily: FUENTES.semibold, fontSize: 14, color: tema.riesgo.critico },
});
