import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { FUENTES, tema } from '@/tema';

const PARA_QUE = [
  ['Ver dónde está el riesgo', 'Ubica las viviendas en zonas de inundación, deslizamiento o incendio forestal.'],
  ['Entender por qué', 'Cada vivienda tiene un puntaje de 0 a 100 que explica qué la pone en riesgo.'],
  ['Decidir qué hacer primero', 'Cada zona tiene un plan: mitigar, reubicar, vigilar y comunicar, con costos y metas.'],
  ['Avisar a tiempo', 'El equipo de gestión del riesgo decide cuándo enviar alertas a cada zona.'],
] as const;

const IMPACTO = [
  ['Familias en zonas de amenaza', 'Con prioridad para niños menores de 5 años, adultos mayores y personas con discapacidad.'],
  ['Equipos de gestión del riesgo', 'Funcionarios que priorizan visitas, obras y reubicaciones con datos claros.'],
  ['Toda la comunidad', 'Cualquier persona puede consultar su barrio y recibir alertas de su zona.'],
] as const;

/** Sección "Inicio" antes de iniciar sesión: propósito, para qué sirve y a quiénes busca impactar. */
export function SeccionInicio() {
  return (
    <View style={styles.bloque} accessibilityRole="summary">
      <Text style={styles.titulo} accessibilityRole="header">
        Inicio
      </Text>
      <View style={styles.subrayado} />
      <Text style={styles.texto}>
        <Text style={styles.negrita}>GeoVigía</Text> es un proyecto de la UNGRD para prevenir
        desastres en Barranquilla. Reúne el mapa de amenazas, el riesgo de cada vivienda y el plan de
        acción por zona, para actuar antes de una emergencia.
      </Text>

      <Text style={styles.subtitulo}>¿Para qué sirve?</Text>
      {PARA_QUE.map(([t, d], i) => (
        <View key={t} style={styles.fila}>
          <View style={styles.numero}>
            <Text style={styles.numeroTexto}>{i + 1}</Text>
          </View>
          <View style={styles.filaTextos}>
            <Text style={styles.itemTitulo}>{t}</Text>
            <Text style={styles.itemTexto}>{d}</Text>
          </View>
        </View>
      ))}

      <Text style={styles.subtitulo}>¿A quiénes busca impactar?</Text>
      {IMPACTO.map(([t, d]) => (
        <View key={t} style={styles.tarjeta}>
          <Text style={styles.itemTitulo}>{t}</Text>
          <Text style={styles.itemTexto}>{d}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bloque: { marginBottom: 20 },
  titulo: { fontFamily: FUENTES.extrabold, fontSize: 20, color: tema.marca.azul },
  subrayado: { height: 4, width: 48, backgroundColor: tema.marca.amarillo, borderRadius: 2, marginTop: 4, marginBottom: 10 },
  texto: { fontFamily: FUENTES.regular, fontSize: 15, lineHeight: 22, color: tema.marca.gris },
  negrita: { fontFamily: FUENTES.bold, color: tema.marca.azul },
  subtitulo: { fontFamily: FUENTES.bold, fontSize: 16, color: tema.marca.azul, marginTop: 16, marginBottom: 8 },
  fila: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  numero: {
    width: 26, height: 26, borderRadius: 13, backgroundColor: tema.marca.azul,
    alignItems: 'center', justifyContent: 'center', marginTop: 2,
  },
  numeroTexto: { fontFamily: FUENTES.extrabold, fontSize: 13, color: tema.marca.amarillo },
  filaTextos: { flex: 1 },
  itemTitulo: { fontFamily: FUENTES.bold, fontSize: 15, color: tema.marca.azul },
  itemTexto: { fontFamily: FUENTES.regular, fontSize: 14, lineHeight: 20, color: tema.marca.gris, marginTop: 2 },
  tarjeta: {
    borderLeftWidth: 4, borderLeftColor: tema.marca.amarillo, backgroundColor: tema.marca.grisClaro + '33',
    borderRadius: tema.radio.sm, padding: 12, marginBottom: 8,
  },
});
