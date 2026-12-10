import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import type { Nivel, TipoAmenaza } from '@territorio/shared';
import { enviarReporteCiudadano } from '@/api';
import { BadgeNivel } from '@/components/BadgeNivel';
import { FranjaInstitucional } from '@/components/FranjaInstitucional';
import { useSesion } from '@/context/SesionContext';
import { FUENTES, tema } from '@/tema';

const OPCIONES: { valor: TipoAmenaza; etiqueta: string }[] = [
  { valor: 'inundacion', etiqueta: 'Inundación' },
  { valor: 'deslizamiento', etiqueta: 'Deslizamiento' },
  { valor: 'incendio_forestal', etiqueta: 'Incendio forestal' },
];

export default function ReportarScreen() {
  const { usuario } = useSesion();
  const [tipoEvento, setTipoEvento] = useState<TipoAmenaza>('inundacion');
  const [descripcion, setDescripcion] = useState('');
  const [lat, setLat] = useState<number | null>(null);
  const [lon, setLon] = useState<number | null>(null);
  const [precision, setPrecision] = useState<number | null>(null);
  const [buscandoGps, setBuscandoGps] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultado, setResultado] = useState<{
    id_reporte: number;
    id_zona: string | null;
    celda_h3: string | null;
    severidad_ia: Nivel | null;
    analisis_ia: string | null;
  } | null>(null);

  async function capturarGps() {
    setError(null);
    setBuscandoGps(true);
    try {
      const permiso = await Location.requestForegroundPermissionsAsync();
      if (permiso.status !== 'granted') {
        setError('Activa el permiso de ubicación para registrar las coordenadas del reporte.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      setLat(pos.coords.latitude);
      setLon(pos.coords.longitude);
      setPrecision(pos.coords.accuracy ? Math.round(pos.coords.accuracy) : null);
    } catch (err) {
      setError((err as Error).message || 'No se pudo obtener la ubicación GPS.');
    } finally {
      setBuscandoGps(false);
    }
  }

  async function enviar() {
    setError(null);
    if (lat === null || lon === null) {
      setError('Primero captura las coordenadas GPS del lugar del evento.');
      return;
    }
    if (descripcion.trim().length < 5) {
      setError('Describe brevemente el accidente (mínimo 5 caracteres).');
      return;
    }

    setEnviando(true);
    try {
      const data = await enviarReporteCiudadano({
        tipo_evento: tipoEvento,
        descripcion: descripcion.trim(),
        lat,
        lon,
        precision_gps_m: precision ?? undefined,
        foto_capturada_en: new Date().toISOString(),
        reportado_por: usuario?.nombre,
      });
      setResultado(data);
      setDescripcion('');
    } catch (err) {
      setError((err as Error).message || 'No se pudo enviar el reporte.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.volver}>
          <Text style={styles.volverTexto}>← Volver</Text>
        </Pressable>
        <Text style={styles.headerTitulo}>Reportar accidente</Text>
      </View>

      <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
        <Text style={styles.subtitulo}>
          Reporta deslizamientos, inundaciones o incendios forestales con tus coordenadas GPS para
          análisis con QVAC.
        </Text>

        {resultado ? (
          <View style={styles.tarjetaOk}>
            <View style={styles.filaOk}>
              <Text style={styles.okTitulo}>Reporte #{resultado.id_reporte} guardado</Text>
              {resultado.severidad_ia ? <BadgeNivel nivel={resultado.severidad_ia} /> : null}
            </View>
            <Text style={styles.okMeta}>
              Zona: {resultado.id_zona ?? 'Pendiente'} · H3: {resultado.celda_h3 ?? 'N/A'}
            </Text>
            {resultado.analisis_ia ? (
              <Text style={styles.okAnalisis}>{resultado.analisis_ia}</Text>
            ) : null}
          </View>
        ) : null}

        <Text style={styles.label}>1. Tipo de evento</Text>
        <View style={styles.filaTipos}>
          {OPCIONES.map((op) => {
            const activo = tipoEvento === op.valor;
            return (
              <Pressable
                key={op.valor}
                onPress={() => setTipoEvento(op.valor)}
                style={[styles.chip, activo && styles.chipActivo]}
              >
                <Text style={[styles.chipTexto, activo && styles.chipTextoActivo]}>
                  {op.etiqueta}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.label}>2. Ubicación GPS base</Text>
        <Pressable
          style={[styles.botonAmarillo, buscandoGps && styles.deshabilitado]}
          onPress={capturarGps}
          disabled={buscandoGps}
        >
          <Text style={styles.botonAmarilloTexto}>
            {buscandoGps ? 'Obteniendo GPS...' : 'Capturar ubicación GPS actual'}
          </Text>
        </Pressable>
        {lat !== null && lon !== null ? (
          <Text style={styles.coordsTexto}>
            GPS: {lat.toFixed(5)}, {lon.toFixed(5)}
            {precision !== null ? ` (±${precision} m)` : ''}
          </Text>
        ) : null}

        <Text style={styles.label}>3. Descripción del incidente</Text>
        <TextInput
          style={styles.textarea}
          multiline
          numberOfLines={4}
          value={descripcion}
          onChangeText={setDescripcion}
          placeholder="Describe lo observado (sin datos personales de terceros)."
          placeholderTextColor={tema.marca.gris}
        />

        {error ? (
          <View style={styles.cajaError}>
            <Text style={styles.cajaErrorTexto}>{error}</Text>
          </View>
        ) : null}

        <Pressable
          style={[styles.botonPrimario, enviando && styles.deshabilitado]}
          onPress={enviar}
          disabled={enviando}
        >
          {enviando ? (
            <ActivityIndicator color={tema.marca.blanco} />
          ) : (
            <Text style={styles.botonPrimarioTexto}>Enviar reporte con GPS</Text>
          )}
        </Pressable>
      </ScrollView>
      <FranjaInstitucional />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: tema.marca.blanco },
  header: {
    backgroundColor: tema.marca.azul,
    paddingTop: 48,
    paddingBottom: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  volver: { paddingVertical: 4, paddingHorizontal: 6 },
  volverTexto: { fontFamily: FUENTES.bold, fontSize: 15, color: tema.marca.amarillo },
  headerTitulo: { fontFamily: FUENTES.extrabold, fontSize: 18, color: tema.marca.blanco },
  contenido: { padding: 16, paddingBottom: 28 },
  subtitulo: {
    fontFamily: FUENTES.regular,
    fontSize: 15,
    color: tema.marca.gris,
    lineHeight: 21,
    marginBottom: 16,
  },
  label: {
    fontFamily: FUENTES.bold,
    fontSize: 14,
    color: tema.marca.azul,
    marginTop: 12,
    marginBottom: 8,
  },
  filaTipos: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderWidth: 1,
    borderColor: tema.marca.azul,
    borderRadius: tema.radio.sm,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipActivo: { backgroundColor: tema.marca.azul },
  chipTexto: { fontFamily: FUENTES.semibold, fontSize: 13, color: tema.marca.azul },
  chipTextoActivo: { color: tema.marca.blanco },
  botonAmarillo: {
    backgroundColor: tema.marca.amarillo,
    borderRadius: tema.radio.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  botonAmarilloTexto: { fontFamily: FUENTES.bold, fontSize: 14, color: tema.marca.azul },
  coordsTexto: {
    fontFamily: FUENTES.semibold,
    fontSize: 13,
    color: tema.marca.azul,
    marginTop: 8,
  },
  textarea: {
    borderWidth: 1,
    borderColor: tema.marca.grisClaro,
    borderRadius: tema.radio.md,
    padding: 12,
    minHeight: 96,
    textAlignVertical: 'top',
    fontFamily: FUENTES.regular,
    fontSize: 15,
    color: tema.marca.azul,
    marginBottom: 14,
  },
  botonPrimario: {
    backgroundColor: tema.marca.azul,
    borderRadius: tema.radio.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  botonPrimarioTexto: { fontFamily: FUENTES.semibold, fontSize: 15, color: tema.marca.blanco },
  deshabilitado: { opacity: 0.65 },
  cajaError: {
    borderWidth: 1,
    borderColor: tema.riesgo.critico,
    borderRadius: tema.radio.md,
    padding: 12,
    marginBottom: 14,
  },
  cajaErrorTexto: { fontFamily: FUENTES.semibold, fontSize: 14, color: tema.riesgo.critico },
  tarjetaOk: {
    borderWidth: 2,
    borderColor: tema.marca.azul,
    borderRadius: tema.radio.md,
    padding: 14,
    marginBottom: 16,
  },
  filaOk: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  okTitulo: { fontFamily: FUENTES.extrabold, fontSize: 16, color: tema.marca.azul },
  okMeta: { fontFamily: FUENTES.semibold, fontSize: 13, color: tema.marca.gris, marginBottom: 6 },
  okAnalisis: { fontFamily: FUENTES.regular, fontSize: 14, color: tema.marca.gris, lineHeight: 20 },
});
