import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
import { BadgeNivel } from '@/components/BadgeNivel';
import { ImpactoPlan } from '@/components/ImpactoPlan';
import { FranjaInstitucional } from '@/components/FranjaInstitucional';
import { SeccionInicio } from '@/components/SeccionInicio';
import { TarjetaCifra } from '@/components/TarjetaCifra';
import { useSesion } from '@/context/SesionContext';
import { registrarPushParaZonas } from '@/services/notificaciones';
import {
  CONTENEDOR,
  ETIQUETA_AMENAZA,
  FUENTES,
  formatearNumero,
  nivelPredominante,
  tema,
} from '@/tema';

export default function InicioScreen() {
  const { usuario, rol, zonasSeleccionadas, toggleZona } = useSesion();
  const [zonas, setZonas] = useState<Zona[]>([]);
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);
  const [registrandoPush, setRegistrandoPush] = useState(false);
  const [mensajePush, setMensajePush] = useState<string | null>(null);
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
      setCargando(false);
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
      })
      .finally(() => {
        if (activo) setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, []);

  const onActivarAlertas = async () => {
    setRegistrandoPush(true);
    setMensajePush(null);
    try {
      const resultado = await registrarPushParaZonas(zonasSeleccionadas);
      setMensajePush(resultado.mensaje);
    } catch (err) {
      setMensajePush((err as Error).message || 'No se pudo registrar el dispositivo.');
    } finally {
      setRegistrandoPush(false);
    }
  };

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
            Elige las zonas de tu interés para consultar el mapa y recibir alertas tempranas por
            lluvia o eventos.
          </Text>
          {estaUsandoMock ? (
            <View style={styles.pillMock}>
              <Text style={styles.pillMockTexto}>Modo demostración (datos locales)</Text>
            </View>
          ) : null}
        </View>

        {!usuario ? <SeccionInicio /> : null}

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
          <TarjetaCifra cifra={zonasSeleccionadas.length} etiqueta="Tus zonas activas" />
        </View>

        <View style={styles.bloqueAcciones}>
          <Pressable
            style={[styles.botonDestacado, registrandoPush && styles.botonDeshabilitado]}
            onPress={onActivarAlertas}
            disabled={registrandoPush}
          >
            <Text style={styles.botonDestacadoTexto}>
              {registrandoPush ? 'Activando alertas...' : 'Activar alertas en este celular'}
            </Text>
          </Pressable>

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

          {mensajePush ? (
            <View style={styles.cajaMensaje}>
              <Text style={styles.cajaMensajeTexto}>{mensajePush}</Text>
            </View>
          ) : null}
        </View>

        {impacto ? <ImpactoPlan impacto={impacto} /> : null}

        <Text style={styles.seccionTitulo}>Selecciona tus zonas de interés</Text>
        <Text style={styles.seccionAyuda}>
          Puedes usar la app sin cuenta. Tus zonas quedan guardadas para filtrar alertas y recibir
          notificaciones push.
        </Text>

        {cargando ? (
          <ActivityIndicator size="large" color={tema.marca.azul} style={styles.loader} />
        ) : error ? (
          <View style={styles.cajaError}>
            <Text style={styles.cajaErrorTexto}>{error}</Text>
          </View>
        ) : (
          zonas.map((zona) => {
            const seleccionada = zonasSeleccionadas.includes(zona.id_zona);
            const nivel = nivelPredominante(zona.por_nivel);

            return (
              <Pressable
                key={zona.id_zona}
                style={[styles.tarjetaZona, seleccionada && styles.tarjetaZonaActiva]}
                onPress={() => {
                  if (seleccionada && zonasSeleccionadas.length === 1) {
                    setMensajePush('Debes tener al menos una zona elegida.');
                    return;
                  }
                  toggleZona(zona.id_zona).catch((err: Error) =>
                    setMensajePush(err.message || 'No se pudo guardar la zona en tu cuenta.'),
                  );
                }}
              >
                <View style={styles.zonaHeader}>
                  <View style={styles.zonaTitulos}>
                    <Text style={styles.zonaCodigo}>{zona.id_zona}</Text>
                    <Text style={styles.zonaNombre}>{zona.nombre_zona}</Text>
                  </View>
                  <BadgeNivel nivel={nivel} />
                </View>

                <Text style={styles.zonaMeta}>
                  Amenaza: {ETIQUETA_AMENAZA[zona.tipo_amenaza] ?? zona.tipo_amenaza} · {zona.inmuebles} inmuebles ·
                  Puntaje prom. {zona.puntaje_promedio}
                </Text>

                <Text style={styles.zonaEstado}>
                  {seleccionada
                    ? usuario
                      ? '✓ Guardada en tu cuenta'
                      : '✓ Elegida en este celular'
                    : 'Toca para elegirla'}
                </Text>
              </Pressable>
            );
          })
        )}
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
  filaCifras: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
  bloqueAcciones: { gap: 10, marginBottom: 20 },
  botonDestacado: {
    backgroundColor: tema.marca.amarillo,
    borderRadius: tema.radio.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  botonDestacadoTexto: { fontFamily: FUENTES.bold, fontSize: 15, color: tema.marca.azul },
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
  botonDeshabilitado: { opacity: 0.65 },
  cajaMensaje: {
    backgroundColor: tema.marca.grisClaro,
    borderRadius: tema.radio.sm,
    padding: 12,
  },
  cajaMensajeTexto: { fontFamily: FUENTES.semibold, fontSize: 14, color: tema.marca.azul },
  seccionTitulo: {
    fontFamily: FUENTES.extrabold,
    fontSize: 18,
    color: tema.marca.azul,
    marginBottom: 4,
  },
  seccionAyuda: {
    fontFamily: FUENTES.regular,
    fontSize: 14,
    color: tema.marca.gris,
    marginBottom: 12,
    lineHeight: 20,
  },
  loader: { marginVertical: 24 },
  cajaError: {
    borderRadius: tema.radio.md,
    borderWidth: 1,
    borderColor: tema.riesgo.critico,
    padding: 12,
  },
  cajaErrorTexto: { fontFamily: FUENTES.semibold, fontSize: 14, color: tema.riesgo.critico },
  tarjetaZona: {
    backgroundColor: tema.marca.blanco,
    borderRadius: tema.radio.md,
    borderWidth: 1,
    borderColor: tema.marca.grisClaro,
    padding: 14,
    marginBottom: 10,
  },
  tarjetaZonaActiva: { borderColor: tema.marca.azul, borderWidth: 2 },
  zonaHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  zonaTitulos: { flex: 1, marginRight: 10 },
  zonaCodigo: { fontFamily: FUENTES.extrabold, fontSize: 13, color: tema.marca.azul },
  zonaNombre: { fontFamily: FUENTES.bold, fontSize: 16, color: tema.marca.azul },
  zonaMeta: { fontFamily: FUENTES.regular, fontSize: 14, color: tema.marca.gris, marginBottom: 6 },
  zonaEstado: { fontFamily: FUENTES.semibold, fontSize: 13, color: tema.marca.azul },
});
