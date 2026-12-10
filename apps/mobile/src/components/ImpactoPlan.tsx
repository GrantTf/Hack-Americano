import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ImpactoPlan as Impacto } from '@territorio/shared';
import { ETIQUETA_AMENAZA, FUENTES, formatearCop, formatearNumero, tema } from '../tema';

function Cifra({
  etiqueta,
  antes,
  despues,
  nota,
}: {
  etiqueta: string;
  antes: string;
  despues: string;
  nota: string;
}) {
  return (
    <View style={styles.cifra} accessible accessibilityLabel={`${etiqueta}: ${antes} pasa a ${despues}. ${nota}`}>
      <Text style={styles.cifraEtiqueta}>{etiqueta}</Text>
      <View style={styles.cifraFila}>
        <Text style={styles.cifraAntes}>{antes}</Text>
        <Text style={styles.cifraFlecha}>→</Text>
        <Text style={styles.cifraDespues}>{despues}</Text>
      </View>
      <Text style={styles.cifraNota}>{nota}</Text>
    </View>
  );
}

/** Sección pública "Impacto del plan": antes / después, solo agregados (Ley 1581). Igual que la web. */
export function ImpactoPlan({ impacto }: { impacto: Impacto }) {
  const t = impacto.total;
  const pct = (a: number, b: number) => (a > 0 ? Math.round(((a - b) / a) * 100) : 0);

  return (
    <View style={styles.seccion}>
      <Text style={styles.titulo} accessibilityRole="header">
        Impacto esperado del plan de prevención
      </Text>
      <View style={styles.acento} />
      <Text style={styles.intro}>
        Si se ejecutan las acciones del plan en las {formatearNumero(impacto.por_zona.length)} zonas,{' '}
        <Text style={styles.fuerte}>{formatearNumero(t.personas_bajan_nivel)} personas</Text> en{' '}
        {formatearNumero(t.inmuebles_bajan_nivel)} inmuebles quedarían en un nivel de riesgo menor o
        reubicadas, con una inversión estimada de{' '}
        <Text style={styles.fuerte}>{formatearCop(t.costo_cop)}</Text>.
      </Text>

      <View style={styles.grilla}>
        <Cifra
          etiqueta="Inmuebles en riesgo crítico"
          antes={formatearNumero(t.criticos_antes)}
          despues={formatearNumero(t.criticos_despues)}
          nota={`${formatearNumero(t.reubicados)} reubicados · ${pct(t.criticos_antes, t.criticos_despues)} % menos`}
        />
        <Cifra
          etiqueta="Inmuebles en riesgo alto"
          antes={formatearNumero(t.altos_antes)}
          despues={formatearNumero(t.altos_despues)}
          nota={`${pct(t.altos_antes, t.altos_despues)} % menos con obras, visitas y alertas`}
        />
        <Cifra
          etiqueta="Personas en crítico o alto"
          antes={formatearNumero(t.personas_critico_alto_antes)}
          despues={formatearNumero(t.personas_critico_alto_despues)}
          nota={`${formatearNumero(t.personas_reubicadas)} personas en hogares reubicados`}
        />
        <Cifra
          etiqueta="Puntaje promedio"
          antes={t.puntaje_antes.toFixed(1)}
          despues={t.puntaje_despues.toFixed(1)}
          nota={
            t.costo_por_persona_protegida_cop
              ? `${formatearCop(t.costo_por_persona_protegida_cop)} por persona que baja de nivel`
              : 'Promedio de los inmuebles que siguen en sitio'
          }
        />
      </View>

      {/* En celular la tabla de la web se vuelve una tarjeta por zona. */}
      {impacto.por_zona.map((z) => (
        <View key={z.id_zona} style={styles.zona}>
          <Text style={styles.zonaTitulo}>
            {z.id_zona} <Text style={styles.zonaNombre}>· {z.nombre_zona}</Text>
          </Text>
          <Text style={styles.zonaAmenaza}>{ETIQUETA_AMENAZA[z.tipo_amenaza] ?? z.tipo_amenaza}</Text>
          <View style={styles.zonaFilas}>
            <Text style={styles.zonaDato}>
              Puntaje {z.puntaje_antes.toFixed(1)} → <Text style={styles.fuerte}>{z.puntaje_despues.toFixed(1)}</Text>
            </Text>
            <Text style={styles.zonaDato}>
              Críticos {z.criticos_antes} → <Text style={styles.fuerte}>{z.criticos_despues}</Text>
            </Text>
            <Text style={styles.zonaDato}>
              Altos {z.altos_antes} → <Text style={styles.fuerte}>{z.altos_despues}</Text>
            </Text>
            <Text style={styles.zonaDato}>Reubicados {formatearNumero(z.reubicados)}</Text>
          </View>
          <Text style={styles.zonaDato}>
            <Text style={styles.fuerte}>{formatearNumero(z.personas_bajan_nivel)}</Text> de{' '}
            {formatearNumero(z.personas)} personas bajan de nivel · {formatearCop(z.costo_cop)}
          </Text>
        </View>
      ))}

      <Text style={styles.metodo}>{impacto.metodo}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  seccion: { marginTop: 8, marginBottom: 20 },
  titulo: { fontFamily: FUENTES.extrabold, fontSize: 18, color: tema.marca.azul },
  acento: {
    height: 4,
    width: 56,
    borderRadius: 2,
    backgroundColor: tema.marca.amarillo,
    marginTop: 4,
    marginBottom: 10,
  },
  intro: {
    fontFamily: FUENTES.regular,
    fontSize: 15,
    lineHeight: 21,
    color: tema.marca.gris,
    marginBottom: 12,
  },
  fuerte: { fontFamily: FUENTES.bold, color: tema.marca.azul },
  grilla: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 },
  cifra: {
    flexGrow: 1,
    flexBasis: 150,
    borderWidth: 1,
    borderColor: tema.marca.grisClaro,
    borderRadius: tema.radio.md,
    padding: 14,
    backgroundColor: tema.marca.blanco,
  },
  cifraEtiqueta: {
    fontFamily: FUENTES.bold,
    fontSize: 12,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    color: tema.marca.azul,
  },
  cifraFila: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: 6, marginTop: 6 },
  cifraAntes: {
    fontFamily: FUENTES.bold,
    fontSize: 17,
    color: tema.marca.gris,
    textDecorationLine: 'line-through',
  },
  cifraFlecha: { fontFamily: FUENTES.bold, fontSize: 17, color: tema.marca.azul },
  cifraDespues: { fontFamily: FUENTES.extrabold, fontSize: 28, color: tema.marca.azul },
  cifraNota: { fontFamily: FUENTES.regular, fontSize: 13, color: tema.marca.gris, marginTop: 4 },
  zona: {
    borderWidth: 1,
    borderColor: tema.marca.grisClaro,
    borderRadius: tema.radio.md,
    padding: 12,
    marginBottom: 8,
  },
  zonaTitulo: { fontFamily: FUENTES.bold, fontSize: 15, color: tema.marca.azul },
  zonaNombre: { fontFamily: FUENTES.regular, color: tema.marca.gris },
  zonaAmenaza: { fontFamily: FUENTES.regular, fontSize: 12, color: tema.marca.gris, marginBottom: 6 },
  zonaFilas: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 2, marginBottom: 4 },
  zonaDato: { fontFamily: FUENTES.regular, fontSize: 14, color: tema.marca.azul },
  metodo: { fontFamily: FUENTES.regular, fontSize: 12, color: tema.marca.gris, marginTop: 6 },
});
