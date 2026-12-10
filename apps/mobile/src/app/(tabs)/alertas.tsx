import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
import type { Alerta } from '@territorio/shared';
import { api } from '@/api';
import { FranjaInstitucional } from '@/components/FranjaInstitucional';
import { useSesion } from '@/context/SesionContext';
import { registrarPushParaZonas } from '@/services/notificaciones';
import { CONTENEDOR, FUENTES, tema } from '@/tema';

function formatearFecha(iso: string): string {
  try {
    const fecha = new Date(iso);
    return fecha.toLocaleString('es-CO', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export default function AlertasScreen() {
  const { usuario, zonasSeleccionadas } = useSesion();
  const [alertas, setAlertas] = useState<Alerta[]>([]);
  const [soloMisZonas, setSoloMisZonas] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);
  const [estadoPush, setEstadoPush] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const cargarAlertas = useCallback(async () => {
    try {
      setError(null);
      const data = await api.publicoAlertas();
      setAlertas(data);
    } catch (err) {
      setError((err as Error).message || 'No fue posible cargar las alertas.');
    } finally {
      setCargando(false);
      setRefrescando(false);
    }
  }, []);

  useEffect(() => {
    let activo = true;
    api
      .publicoAlertas()
      .then((data) => {
        if (!activo) return;
        setError(null);
        setAlertas(data);
      })
      .catch((err) => {
        if (!activo) return;
        setError((err as Error).message || 'No fue posible cargar las alertas.');
      })
      .finally(() => {
        if (activo) setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, []);

  const alertasFiltradas = useMemo(() => {
    if (!soloMisZonas || zonasSeleccionadas.length === 0) return alertas;
    return alertas.filter((a) => zonasSeleccionadas.includes(a.id_zona));
  }, [alertas, soloMisZonas, zonasSeleccionadas]);

  const onSincronizarPush = async () => {
    setEstadoPush('Registrando dispositivo...');
    try {
      const res = await registrarPushParaZonas(zonasSeleccionadas);
      setEstadoPush(res.mensaje);
    } catch (err) {
      setEstadoPush((err as Error).message || 'Error al registrar notificaciones.');
    }
  };

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.contenido}
        refreshControl={
          <RefreshControl
            refreshing={refrescando}
            onRefresh={() => {
              setRefrescando(true);
              cargarAlertas();
            }}
            tintColor={tema.marca.azul}
          />
        }
      >
        <Text style={styles.titulo}>Alertas por zona</Text>
        <Text style={styles.subtitulo}>
          Avisos oficiales y alertas automáticas cuando la lluvia supera el umbral de la zona.
        </Text>

        <View style={styles.panelPush}>
          <Text style={styles.panelPushTitulo}>Notificaciones push (FCM)</Text>
          <Text style={styles.panelPushTexto}>
            Zonas activas:{' '}
            {zonasSeleccionadas.length > 0 ? zonasSeleccionadas.join(', ') : 'Ninguna'}
          </Text>
          <Pressable style={styles.botonAmarillo} onPress={onSincronizarPush}>
            <Text style={styles.botonAmarilloTexto}>Sincronizar alertas en este celular</Text>
          </Pressable>
          {estadoPush ? <Text style={styles.estadoPushTexto}>{estadoPush}</Text> : null}
        </View>

        {usuario ? (
          <View style={styles.panelReportar}>
            <Text style={styles.panelReportarTitulo}>¿Ves una emergencia en tu zona?</Text>
            <Text style={styles.panelReportarTexto}>
              Envía un reporte con foto y ubicación GPS para que el equipo de GeoVigía (UNGRD) lo
              revise y decida si emite alerta.
            </Text>
            <Pressable style={styles.botonReportar} onPress={() => router.push('/reportar')}>
              <Text style={styles.botonReportarTexto}>Reportar una emergencia →</Text>
            </Pressable>
          </View>
        ) : null}

        <View style={styles.filaFiltros}>
          <Pressable
            style={[styles.filtroBtn, !soloMisZonas && styles.filtroBtnActivo]}
            onPress={() => setSoloMisZonas(false)}
          >
            <Text style={[styles.filtroTexto, !soloMisZonas && styles.filtroTextoActivo]}>
              Todas ({alertas.length})
            </Text>
          </Pressable>

          <Pressable
            style={[styles.filtroBtn, soloMisZonas && styles.filtroBtnActivo]}
            onPress={() => setSoloMisZonas(true)}
          >
            <Text style={[styles.filtroTexto, soloMisZonas && styles.filtroTextoActivo]}>
              Mis zonas
            </Text>
          </Pressable>
        </View>

        {cargando ? (
          <ActivityIndicator size="large" color={tema.marca.azul} style={styles.loader} />
        ) : error ? (
          <View style={styles.cajaError}>
            <Text style={styles.cajaErrorTexto}>{error}</Text>
          </View>
        ) : alertasFiltradas.length === 0 ? (
          <View style={styles.vacio}>
            <Text style={styles.vacioTexto}>
              No hay alertas recientes para las zonas seleccionadas.
            </Text>
          </View>
        ) : (
          alertasFiltradas.map((alerta) => (
            <View key={alerta.id_notificacion} style={styles.tarjetaAlerta}>
              <View style={styles.alertaHeader}>
                <View style={styles.tagZona}>
                  <Text style={styles.tagZonaTexto}>{alerta.id_zona}</Text>
                </View>
                <Text style={styles.alertaFecha}>{formatearFecha(alerta.creado_en)}</Text>
              </View>
              <Text style={styles.alertaTitulo}>{alerta.titulo}</Text>
              <Text style={styles.alertaMensaje}>{alerta.mensaje}</Text>
            </View>
          ))
        )}
      </ScrollView>
      <FranjaInstitucional />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: tema.marca.blanco },
  contenido: CONTENEDOR,
  titulo: { fontFamily: FUENTES.black, fontSize: 22, color: tema.marca.azul, marginBottom: 4 },
  subtitulo: {
    fontFamily: FUENTES.regular,
    fontSize: 15,
    color: tema.marca.gris,
    lineHeight: 21,
    marginBottom: 14,
  },
  panelPush: {
    backgroundColor: tema.marca.azul,
    borderRadius: tema.radio.md,
    padding: 14,
    marginBottom: 16,
  },
  panelPushTitulo: { fontFamily: FUENTES.bold, fontSize: 16, color: tema.marca.blanco },
  panelPushTexto: {
    fontFamily: FUENTES.regular,
    fontSize: 14,
    color: tema.marca.blanco,
    marginTop: 4,
    marginBottom: 12,
  },
  botonAmarillo: {
    backgroundColor: tema.marca.amarillo,
    borderRadius: tema.radio.sm,
    paddingVertical: 10,
    alignItems: 'center',
  },
  botonAmarilloTexto: { fontFamily: FUENTES.bold, fontSize: 14, color: tema.marca.azul },
  estadoPushTexto: {
    fontFamily: FUENTES.semibold,
    fontSize: 13,
    color: tema.marca.amarillo,
    marginTop: 10,
  },
  panelReportar: {
    backgroundColor: tema.marca.blanco,
    borderRadius: tema.radio.md,
    borderWidth: 1.5,
    borderColor: tema.marca.azul,
    padding: 14,
    marginBottom: 16,
  },
  panelReportarTitulo: { fontFamily: FUENTES.bold, fontSize: 16, color: tema.marca.azul },
  panelReportarTexto: {
    fontFamily: FUENTES.regular,
    fontSize: 14,
    color: tema.marca.gris,
    marginTop: 4,
    marginBottom: 12,
    lineHeight: 20,
  },
  botonReportar: {
    backgroundColor: tema.marca.azul,
    borderRadius: tema.radio.sm,
    paddingVertical: 10,
    alignItems: 'center',
  },
  botonReportarTexto: { fontFamily: FUENTES.bold, fontSize: 14, color: tema.marca.blanco },
  filaFiltros: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  filtroBtn: {
    flex: 1,
    borderRadius: tema.radio.sm,
    borderWidth: 1,
    borderColor: tema.marca.azul,
    paddingVertical: 8,
    alignItems: 'center',
  },
  filtroBtnActivo: { backgroundColor: tema.marca.azul },
  filtroTexto: { fontFamily: FUENTES.semibold, fontSize: 14, color: tema.marca.azul },
  filtroTextoActivo: { color: tema.marca.blanco },
  loader: { marginVertical: 24 },
  cajaError: {
    borderWidth: 1,
    borderColor: tema.riesgo.critico,
    borderRadius: tema.radio.md,
    padding: 12,
  },
  cajaErrorTexto: { fontFamily: FUENTES.semibold, fontSize: 14, color: tema.riesgo.critico },
  vacio: {
    backgroundColor: tema.marca.grisClaro,
    borderRadius: tema.radio.md,
    padding: 16,
    alignItems: 'center',
  },
  vacioTexto: {
    fontFamily: FUENTES.regular,
    fontSize: 15,
    color: tema.marca.azul,
    textAlign: 'center',
  },
  tarjetaAlerta: {
    backgroundColor: tema.marca.blanco,
    borderRadius: tema.radio.md,
    borderWidth: 1,
    borderColor: tema.marca.grisClaro,
    borderLeftWidth: 4,
    borderLeftColor: tema.marca.azul,
    padding: 14,
    marginBottom: 10,
  },
  alertaHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  tagZona: {
    backgroundColor: tema.marca.azul,
    borderRadius: tema.radio.sm,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  tagZonaTexto: { fontFamily: FUENTES.bold, fontSize: 12, color: tema.marca.blanco },
  alertaFecha: { fontFamily: FUENTES.regular, fontSize: 12, color: tema.marca.gris },
  alertaTitulo: { fontFamily: FUENTES.bold, fontSize: 16, color: tema.marca.azul, marginBottom: 4 },
  alertaMensaje: { fontFamily: FUENTES.regular, fontSize: 15, color: tema.marca.gris, lineHeight: 21 },
});
