import React from 'react';
import { StyleSheet, View } from 'react-native';
import { tema } from '../tema';

export function FranjaInstitucional() {
  return <View style={styles.franja} />;
}

const styles = StyleSheet.create({
  franja: {
    height: 6,
    width: '100%',
    backgroundColor: tema.marca.amarillo,
  },
});
