import React, { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import type { ImpactoPlan as Impacto } from '@territorio/shared';
import { URL_API } from '../api';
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

/**
 * Sección pública "Impacto del plan": antes / después, solo agregados (Ley 1581). Igual que la web.
 * Un menú desplegable cambia las 4 cifras entre el total y cada zona; el detalle completo va en el CSV.
 */
export function ImpactoPlan({ impacto }: { impacto: Impacto }) {
  const [zonaSel, setZonaSel] = useState('todas');
  const [abierto, setAbierto] = useState(false);
  const zona = impacto.por_zona.find((z) => z.id_zona === zonaSel);
  const d = zona ?? impacto.total;
  const costoPorPersona = zona
    ? zona.personas_bajan_nivel > 0
      ? zona.costo_cop / zona.personas_bajan_nivel
      : null
    : impacto.total.costo_por_persona_protegida_cop;
  const pct = (a: number, b: number) => (a > 0 ? Math.round(((a - b) / a) * 100) : 0);
  const etiquetaSel = zona
    ? `${zona.id_zona} · ${zona.nombre_zona}`
    : `Todas las zonas (${formatearNumero(impacto.por_zona.length)})`;

  const opciones = [
    { id: 'todas', titulo: `Todas las zonas (${formatearNumero(impacto.por_zona.length)})`, sub: 'Total del plan' },
    ...impacto.por_zona.map((z) => ({
      id: z.id_zona,
      titulo: `${z.id_zona} · ${z.nombre_zona}`,
      sub: ETIQUETA_AMENAZA[z.tipo_amenaza] ?? z.tipo_amenaza,
    })),
  ];

  return (
    <View style={styles.seccion}>
      <Text style={styles.titulo} accessibilityRole="header">
        Impacto esperado del plan de prevención
      </Text>
      <View style={styles.acento} />

      <Text style={styles.selectorEtiqueta}>Ver impacto en</Text>
      <Pressable
        style={styles.selector}
        onPress={() => setAbierto((v) => !v)}
        accessibilityRole="button"
        accessibilityState={{ expanded: abierto }}
        accessibilityLabel={`Zona seleccionada: ${etiquetaSel}. Toca para cambiar`}
      >
        <Text style={styles.selectorTexto} numberOfLines={1}>
          {etiquetaSel}
        </Text>
        <Text style={styles.selectorFlecha}>{abierto ? '▲' : '▼'}</Text>
      </Pressable>
      {abierto ? (
        <View style={styles.lista}>
          {opciones.map((o) => {
            const activa = o.id === zonaSel;
            return (
              <Pressable
                key={o.id}
                style={[styles.opcion, activa && styles.opcionActiva]}
                onPress={() => {
                  setZonaSel(o.id);
                  setAbierto(false);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: activa }}
              >
                <Text style={[styles.opcionTitulo, activa && styles.fuerte]}>{o.titulo}</Text>
                <Text style={styles.opcionSub}>{o.sub}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      <Text style={styles.intro}>
        {zona
          ? `En ${zona.nombre_zona}, con ${formatearNumero(zona.inmuebles)} inmuebles y ${formatearNumero(zona.personas)} personas, el plan dejaría a `
          : `Si se ejecutan las acciones del plan en las ${formatearNumero(impacto.por_zona.length)} zonas, `}
        <Text style={styles.fuerte}>{formatearNumero(d.personas_bajan_nivel)} personas</Text> en{' '}
        {formatearNumero(d.inmuebles_bajan_nivel)} inmuebles en un nivel de riesgo menor o reubicadas, con una
        inversión estimada de <Text style={styles.fuerte}>{formatearCop(d.costo_cop)}</Text>.
      </Text>

      <View style={styles.grilla}>
        <Cifra
          etiqueta="Inmuebles en riesgo crítico"
          antes={formatearNumero(d.criticos_antes)}
          despues={formatearNumero(d.criticos_despues)}
          nota={`${formatearNumero(d.reubicados)} reubicados · ${pct(d.criticos_antes, d.criticos_despues)} % menos`}
        />
        <Cifra
          etiqueta="Inmuebles en riesgo alto"
          antes={formatearNumero(d.altos_antes)}
          despues={formatearNumero(d.altos_despues)}
          nota={`${pct(d.altos_antes, d.altos_despues)} % menos con obras, visitas y alertas`}
        />
        <Cifra
          etiqueta="Personas en crítico o alto"
          antes={formatearNumero(d.personas_critico_alto_antes)}
          despues={formatearNumero(d.personas_critico_alto_despues)}
          nota={`${formatearNumero(d.personas_reubicadas)} personas en hogares reubicados`}
        />
        <Cifra
          etiqueta="Puntaje promedio"
          antes={d.puntaje_antes.toFixed(1)}
          despues={d.puntaje_despues.toFixed(1)}
          nota={
            costoPorPersona
              ? `${formatearCop(costoPorPersona)} por persona que baja de nivel`
              : 'Promedio de los inmuebles que siguen en sitio'
          }
        />
      </View>

      <Pressable
        style={styles.botonCsv}
        onPress={() => void Linking.openURL(`${URL_API}/publico/impacto.csv`)}
        accessibilityRole="link"
        accessibilityLabel="Descargar CSV con el impacto de todas las zonas"
      >
        <Text style={styles.botonCsvTexto}>Descargar CSV de todas las zonas</Text>
      </Pressable>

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
    marginTop: 12,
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
  selectorEtiqueta: { fontFamily: FUENTES.bold, fontSize: 14, color: tema.marca.azul, marginBottom: 6 },
  selector: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: tema.marca.azul,
    borderRadius: tema.radio.md,
    paddingHorizontal: 14,
    backgroundColor: tema.marca.blanco,
  },
  selectorTexto: { flex: 1, fontFamily: FUENTES.bold, fontSize: 15, color: tema.marca.azul },
  selectorFlecha: { fontFamily: FUENTES.bold, fontSize: 12, color: tema.marca.azul },
  lista: {
    marginTop: 4,
    borderWidth: 1,
    borderColor: tema.marca.grisClaro,
    borderRadius: tema.radio.md,
    backgroundColor: tema.marca.blanco,
    overflow: 'hidden',
  },
  opcion: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: tema.marca.grisClaro,
  },
  opcionActiva: { backgroundColor: '#FFF6CC', borderLeftWidth: 4, borderLeftColor: tema.marca.amarillo },
  opcionTitulo: { fontFamily: FUENTES.regular, fontSize: 15, color: tema.marca.azul },
  opcionSub: { fontFamily: FUENTES.regular, fontSize: 12, color: tema.marca.gris },
  botonCsv: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: tema.marca.azul,
    borderRadius: tema.radio.md,
    paddingHorizontal: 14,
  },
  botonCsvTexto: { fontFamily: FUENTES.bold, fontSize: 15, color: tema.marca.azul },
  metodo: { fontFamily: FUENTES.regular, fontSize: 12, color: tema.marca.gris, marginTop: 6 },
});
