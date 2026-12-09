import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Nivel } from '@territorio/shared';
import { colorTextoNivel, ETIQUETA_NIVEL, FUENTES, tema } from '../tema';

interface BadgeNivelProps {
  nivel: Nivel;
  grande?: boolean;
}

export function BadgeNivel({ nivel, grande = false }: BadgeNivelProps) {
  return (
    <View
      style={[
        styles.badge,
        grande && styles.badgeGrande,
        { backgroundColor: tema.riesgo[nivel] },
      ]}
      accessibilityRole="text"
      accessibilityLabel={`Nivel de riesgo ${ETIQUETA_NIVEL[nivel]}`}
    >
      <Text
        style={[
          styles.texto,
          grande && styles.textoGrande,
          { color: colorTextoNivel(nivel) },
        ]}
      >
        {ETIQUETA_NIVEL[nivel]}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: tema.radio.sm,
    alignSelf: 'flex-start',
  },
  badgeGrande: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: tema.radio.md,
  },
  texto: {
    fontFamily: FUENTES.bold,
    fontSize: 13,
  },
  textoGrande: {
    fontSize: 16,
  },
});
