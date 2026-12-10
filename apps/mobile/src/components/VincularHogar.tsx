import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { SolicitudHogar } from '@territorio/shared';
import { api } from '../api';
import { FUENTES, tema } from '../tema';

/** Cuando la cuenta aún no tiene casa vinculada: la persona escribe su dirección y la alcaldía la confirma. */
export function VincularHogar() {
  const [actual, setActual] = useState<SolicitudHogar | null>(null);
  const [cargando, setCargando] = useState(true);
  const [direccion, setDireccion] = useState('');
  const [barrio, setBarrio] = useState('');
  const [predial, setPredial] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let activo = true;
    api
      .miSolicitudHogar()
      .then((s) => activo && setActual(s))
      .catch(() => undefined)
      .finally(() => activo && setCargando(false));
    return () => {
      activo = false;
    };
  }, []);

  async function enviar() {
    setError(null);
    if (direccion.trim().length < 5) {
      setError('Escribe la dirección completa de tu casa.');
      return;
    }
    setEnviando(true);
    try {
      setActual(
        await api.pedirVinculoHogar({
          direccion: direccion.trim(),
          barrio: barrio.trim() || undefined,
          codigo_predial: predial.trim() || undefined,
        }),
      );
    } catch (err) {
      setError((err as Error).message || 'No se pudo enviar. Intenta de nuevo.');
    } finally {
      setEnviando(false);
    }
  }

  if (cargando) return <ActivityIndicator color={tema.marca.azul} style={styles.loader} />;

  if (actual?.estado === 'pendiente') {
    return (
      <View style={styles.caja}>
        <Text style={styles.titulo}>Estamos revisando tu dirección</Text>
        <Text style={styles.cuerpo}>
          Recibimos <Text style={styles.fuerte}>{actual.direccion}</Text>
          {actual.barrio ? `, ${actual.barrio}` : ''}. Cuando la alcaldía la confirme, aquí verás el
          nivel de riesgo de tu casa y qué hacer.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.tarjeta}>
      <Text style={styles.titulo}>Agrega tu casa</Text>
      <Text style={styles.cuerpo}>
        Escribe tu dirección. La alcaldía la confirma y luego verás aquí el nivel de riesgo de tu casa
        y qué hacer.
      </Text>
      {actual?.estado === 'rechazada' ? (
        <Text style={styles.aviso}>
          No pudimos confirmar la dirección anterior{actual.nota ? `: ${actual.nota}` : ''}. Revísala y
          envíala otra vez.
        </Text>
      ) : null}

      <Text style={styles.label}>Dirección</Text>
      <TextInput
        style={styles.input}
        value={direccion}
        onChangeText={setDireccion}
        placeholder="Ej. Calle 45 # 12-30"
        placeholderTextColor={tema.marca.gris}
      />
      <Text style={styles.label}>Barrio</Text>
      <TextInput style={styles.input} value={barrio} onChangeText={setBarrio} />
      <Text style={styles.label}>Código predial (opcional)</Text>
      <TextInput
        style={styles.input}
        value={predial}
        onChangeText={setPredial}
        placeholder="Está en el recibo del predial"
        placeholderTextColor={tema.marca.gris}
      />
      {error ? <Text style={styles.aviso}>{error}</Text> : null}
      <Pressable style={[styles.boton, enviando && styles.deshabilitado]} onPress={enviar} disabled={enviando}>
        <Text style={styles.botonTexto}>{enviando ? 'Enviando...' : 'Enviar dirección'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  loader: { marginVertical: 24 },
  caja: { backgroundColor: tema.marca.grisClaro, borderRadius: tema.radio.md, padding: 16 },
  tarjeta: {
    borderWidth: 1,
    borderColor: tema.marca.grisClaro,
    borderRadius: tema.radio.md,
    padding: 16,
  },
  titulo: { fontFamily: FUENTES.extrabold, fontSize: 17, color: tema.marca.azul, marginBottom: 4 },
  cuerpo: { fontFamily: FUENTES.regular, fontSize: 15, color: tema.marca.gris, lineHeight: 21, marginBottom: 8 },
  fuerte: { fontFamily: FUENTES.bold, color: tema.marca.azul },
  aviso: { fontFamily: FUENTES.semibold, fontSize: 14, color: tema.riesgo.critico, marginBottom: 8 },
  label: { fontFamily: FUENTES.bold, fontSize: 14, color: tema.marca.azul, marginTop: 8, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: tema.marca.grisClaro,
    borderRadius: tema.radio.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: FUENTES.regular,
    fontSize: 15,
    color: tema.marca.azul,
  },
  boton: {
    marginTop: 14,
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: tema.marca.azul,
    borderRadius: tema.radio.md,
  },
  botonTexto: { fontFamily: FUENTES.bold, fontSize: 15, color: tema.marca.blanco },
  deshabilitado: { opacity: 0.65 },
});
