import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { FUENTES, tema } from '../tema';

interface TarjetaCifraProps {
  cifra: string | number;
  etiqueta: string;
  subetiqueta?: string;
}

export function TarjetaCifra({ cifra, etiqueta, subetiqueta }: TarjetaCifraProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.cifra}>{cifra}</Text>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      {subetiqueta ? <Text style={styles.subetiqueta}>{subetiqueta}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: tema.marca.blanco,
    borderRadius: tema.radio.md,
    borderWidth: 1,
    borderColor: tema.marca.grisClaro,
    padding: 14,
    alignItems: 'center',
  },
  cifra: {
    fontFamily: FUENTES.extrabold,
    fontSize: 28,
    color: tema.marca.azul,
  },
  etiqueta: {
    fontFamily: FUENTES.regular,
    fontSize: 13,
    color: tema.marca.gris,
    textAlign: 'center',
    marginTop: 2,
  },
  subetiqueta: {
    fontFamily: FUENTES.regular,
    fontSize: 11,
    color: tema.marca.gris,
    textAlign: 'center',
    marginTop: 2,
  },
});
