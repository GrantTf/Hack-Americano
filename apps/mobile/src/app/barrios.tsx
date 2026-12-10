import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, TextInput, View } from 'react-native';
import { Stack } from 'expo-router';
import type { PublicoBarrios } from '@territorio/shared';
import { api } from '@/api';
import { BadgeNivel } from '@/components/BadgeNivel';
import { FranjaInstitucional } from '@/components/FranjaInstitucional';
import { TarjetaCifra } from '@/components/TarjetaCifra';
import { CONTENEDOR, FUENTES, formatearNumero, nivelPredominante, tema } from '@/tema';

/** "Riesgo por barrio": la misma vista pública de /barrios en la web, en tarjetas para celular. */
export default function BarriosScreen() {
  const [datos, setDatos] = useState<PublicoBarrios | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState('');

  useEffect(() => {
    let activo = true;
    api
      .publicoBarrios()
      .then((d) => activo && setDatos(d))
      .catch((err) => activo && setError((err as Error).message || 'No fue posible cargar los barrios.'));
    return () => {
      activo = false;
    };
  }, []);

  const filtrados = useMemo(() => {
    const lista = datos?.por_barrio ?? [];
    const q = busqueda.trim().toLowerCase();
    const base = q ? lista.filter((b) => b.barrio.toLowerCase().includes(q)) : lista;
    return [...base].sort(
      (a, b) =>
        b.por_nivel.critico * 1000 + b.por_nivel.alto * 10 - (a.por_nivel.critico * 1000 + a.por_nivel.alto * 10),
    );
  }, [datos, busqueda]);

  return (
    <View style={styles.root}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: 'Riesgo por barrio',
          headerStyle: { backgroundColor: tema.marca.azul },
          headerTintColor: tema.marca.blanco,
          headerTitleStyle: { fontFamily: FUENTES.bold, color: tema.marca.blanco },
        }}
      />
      {error ? (
        <View style={CONTENEDOR}>
          <View style={styles.cajaError}>
            <Text style={styles.cajaErrorTexto}>{error}</Text>
          </View>
        </View>
      ) : !datos ? (
        <ActivityIndicator size="large" color={tema.marca.azul} style={styles.loader} />
      ) : (
        <FlatList
          data={filtrados}
          keyExtractor={(b) => b.barrio}
          contentContainerStyle={CONTENEDOR}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            <View>
              <View style={styles.filaCifras}>
                <TarjetaCifra cifra={formatearNumero(datos.inmuebles)} etiqueta="Inmuebles evaluados" />
                <TarjetaCifra
                  cifra={formatearNumero(datos.personas_expuestas)}
                  etiqueta="Personas expuestas"
                />
                <TarjetaCifra cifra={formatearNumero(datos.por_nivel.critico)} etiqueta="En riesgo crítico" />
                <TarjetaCifra cifra={formatearNumero(datos.por_nivel.alto)} etiqueta="En riesgo alto" />
              </View>
              <Text style={styles.ayuda}>
                Mostrando {filtrados.length} de {datos.por_barrio.length} grupos (mínimo 5 inmuebles por
                grupo, Ley 1581).
              </Text>
              <TextInput
                style={styles.input}
                value={busqueda}
                onChangeText={setBusqueda}
                placeholder="Buscar barrio..."
                placeholderTextColor={tema.marca.gris}
                accessibilityLabel="Buscar barrio"
              />
            </View>
          }
          renderItem={({ item: b }) => (
            <View style={styles.tarjeta}>
              <View style={styles.tarjetaHeader}>
                <Text style={styles.barrio}>{b.barrio}</Text>
                <BadgeNivel nivel={nivelPredominante(b.por_nivel)} />
              </View>
              <Text style={styles.meta}>
                {formatearNumero(b.inmuebles)} inmuebles ·{' '}
                <Text style={{ color: tema.riesgo.critico, fontFamily: FUENTES.bold }}>
                  {b.por_nivel.critico} crítico
                </Text>{' '}
                ·{' '}
                <Text style={{ color: tema.riesgo.alto, fontFamily: FUENTES.bold }}>
                  {b.por_nivel.alto} alto
                </Text>{' '}
                · {b.por_nivel.medio} medio · {b.por_nivel.bajo} bajo
              </Text>
            </View>
          )}
        />
      )}
      <FranjaInstitucional />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: tema.marca.blanco },
  loader: { marginVertical: 32 },
  filaCifras: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 12 },
  ayuda: { fontFamily: FUENTES.regular, fontSize: 13, color: tema.marca.gris, marginBottom: 10 },
  input: {
    borderWidth: 1,
    borderColor: tema.marca.grisClaro,
    borderRadius: tema.radio.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: FUENTES.regular,
    fontSize: 15,
    color: tema.marca.azul,
    marginBottom: 12,
  },
  tarjeta: {
    borderWidth: 1,
    borderColor: tema.marca.grisClaro,
    borderRadius: tema.radio.md,
    padding: 14,
    marginBottom: 10,
  },
  tarjetaHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginBottom: 6,
  },
  barrio: { flex: 1, fontFamily: FUENTES.bold, fontSize: 16, color: tema.marca.azul },
  meta: { fontFamily: FUENTES.regular, fontSize: 14, color: tema.marca.gris, lineHeight: 20 },
  cajaError: {
    borderRadius: tema.radio.md,
    borderWidth: 1,
    borderColor: tema.riesgo.critico,
    padding: 12,
  },
  cajaErrorTexto: { fontFamily: FUENTES.semibold, fontSize: 14, color: tema.riesgo.critico },
});
