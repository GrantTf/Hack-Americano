import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import type { Nivel, TipoAmenaza } from '@territorio/shared';
import { enviarReporteCiudadano } from '@/api';
import { BadgeNivel } from '@/components/BadgeNivel';
import { FranjaInstitucional } from '@/components/FranjaInstitucional';
import { useSesion } from '@/context/SesionContext';
import { CONTENEDOR, FUENTES, tema } from '@/tema';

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
  const [foto, setFoto] = useState<string | null>(null);
  const [fotoTomadaEn, setFotoTomadaEn] = useState<string | null>(null);
  const [procesandoFoto, setProcesandoFoto] = useState(false);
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

  /** Toma o elige una foto y la reduce a 640 px JPEG 0.65, igual que la web (cabe en el límite de la API). */
  async function obtenerFoto(origen: 'camara' | 'galeria') {
    setError(null);
    setProcesandoFoto(true);
    try {
      const permiso =
        origen === 'camara'
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permiso.granted) {
        setError(
          origen === 'camara'
            ? 'Activa el permiso de cámara para adjuntar la foto.'
            : 'Activa el permiso de fotos para adjuntar una imagen.',
        );
        return;
      }
      const opciones: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 };
      const r =
        origen === 'camara'
          ? await ImagePicker.launchCameraAsync(opciones)
          : await ImagePicker.launchImageLibraryAsync(opciones);
      if (r.canceled || !r.assets[0]) return;
      const asset = r.assets[0];
      const reducida = await ImageManipulator.manipulateAsync(
        asset.uri,
        asset.width > 640 ? [{ resize: { width: 640 } }] : [],
        { compress: 0.65, format: ImageManipulator.SaveFormat.JPEG, base64: true },
      );
      if (!reducida.base64) throw new Error('No se pudo procesar la foto.');
      const dataUrl = `data:image/jpeg;base64,${reducida.base64}`;
      if (dataUrl.length > 120_000) {
        setError('La foto es muy pesada. Intenta con otra o acércate menos.');
        return;
      }
      setFoto(dataUrl);
      setFotoTomadaEn(new Date().toISOString());
      // Si aún no hay GPS, se captura al tomar la foto: el reporte es "donde se tomó la foto".
      if (origen === 'camara' && lat === null) void capturarGps();
    } catch (err) {
      setError((err as Error).message || 'No se pudo adjuntar la foto.');
    } finally {
      setProcesandoFoto(false);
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
        foto_data_url: foto ?? undefined,
        foto_capturada_en: fotoTomadaEn ?? new Date().toISOString(),
        reportado_por: usuario?.nombre,
      });
      setResultado(data);
      setDescripcion('');
      setFoto(null);
      setFotoTomadaEn(null);
    } catch (err) {
      setError((err as Error).message || 'No se pudo enviar el reporte.');
    } finally {
      setEnviando(false);
    }
  }

  if (!usuario) {
    return (
      <View style={styles.root}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.volver}>
            <Text style={styles.volverTexto}>← Volver</Text>
          </Pressable>
          <Text style={styles.headerTitulo}>Reportar accidente</Text>
        </View>
        <View style={styles.contenido}>
          <Text style={styles.subtitulo}>
            Para enviar un reporte necesitas iniciar sesión. Así sabemos que es una persona real y
            el equipo de la alcaldía puede revisarlo.
          </Text>
          <Pressable style={styles.botonIrCuenta} onPress={() => router.replace('/cuenta')}>
            <Text style={styles.botonIrCuentaTexto}>Iniciar sesión o crear cuenta</Text>
          </Pressable>
        </View>
        <FranjaInstitucional />
      </View>
    );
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
          Reporta deslizamientos, inundaciones o incendios forestales con una foto y tus coordenadas GPS
          para análisis con QVAC.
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

        <Text style={styles.label}>2. Foto del lugar (opcional)</Text>
        <View style={styles.filaFoto}>
          <Pressable
            style={[styles.botonFoto, procesandoFoto && styles.deshabilitado]}
            onPress={() => obtenerFoto('camara')}
            disabled={procesandoFoto}
          >
            <Text style={styles.botonFotoTexto}>Tomar foto</Text>
          </Pressable>
          <Pressable
            style={[styles.botonFoto, procesandoFoto && styles.deshabilitado]}
            onPress={() => obtenerFoto('galeria')}
            disabled={procesandoFoto}
          >
            <Text style={styles.botonFotoTexto}>Elegir de la galería</Text>
          </Pressable>
        </View>
        {procesandoFoto ? <ActivityIndicator color={tema.marca.azul} style={styles.fotoCargando} /> : null}
        {foto ? (
          <View style={styles.fotoVista}>
            <Image source={{ uri: foto }} style={styles.fotoImagen} accessibilityLabel="Foto adjunta al reporte" />
            <Pressable onPress={() => setFoto(null)} style={styles.fotoQuitar}>
              <Text style={styles.fotoQuitarTexto}>Quitar foto</Text>
            </Pressable>
          </View>
        ) : null}

        <Text style={styles.label}>3. Ubicación GPS base</Text>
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

        <Text style={styles.label}>4. Descripción del incidente</Text>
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
            <Text style={styles.botonPrimarioTexto}>{foto ? 'Enviar reporte con foto y GPS' : 'Enviar reporte con GPS'}</Text>
          )}
        </Pressable>
      </ScrollView>
      <FranjaInstitucional />
    </View>
  );
}

const styles = StyleSheet.create({
  botonIrCuenta: {
    marginTop: 16,
    backgroundColor: tema.marca.azul,
    borderRadius: tema.radio.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  botonIrCuentaTexto: { fontFamily: FUENTES.bold, fontSize: 15, color: tema.marca.blanco },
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
  contenido: CONTENEDOR,
  filaFoto: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 10 },
  botonFoto: {
    flexGrow: 1,
    flexBasis: 140,
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: tema.marca.azul,
    borderRadius: tema.radio.md,
    paddingVertical: 10,
  },
  botonFotoTexto: { fontFamily: FUENTES.bold, fontSize: 15, color: tema.marca.azul },
  fotoCargando: { marginVertical: 8 },
  fotoVista: { marginBottom: 14 },
  fotoImagen: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: tema.radio.md,
    backgroundColor: tema.marca.grisClaro,
  },
  fotoQuitar: { alignSelf: 'flex-end', minHeight: 44, justifyContent: 'center' },
  fotoQuitarTexto: { fontFamily: FUENTES.semibold, fontSize: 14, color: tema.riesgo.critico },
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
