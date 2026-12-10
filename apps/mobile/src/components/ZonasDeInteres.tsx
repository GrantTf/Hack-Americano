import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Zona } from '@territorio/shared';
import { BadgeNivel } from '@/components/BadgeNivel';
import { useSesion } from '@/context/SesionContext';
import { registrarPushParaZonas } from '@/services/notificaciones';
import { ETIQUETA_AMENAZA, FUENTES, nivelPredominante, tema } from '@/tema';

/**
 * Zonas de interés de este celular + botón para activar las alertas push.
 * Vive en la pestaña Cuenta (antes estaba en Inicio).
 */
export function ZonasDeInteres({ zonas, cargando }: { zonas: Zona[]; cargando?: boolean }) {
  const { usuario, zonasSeleccionadas, toggleZona } = useSesion();
  const [registrando, setRegistrando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);

  const onActivarAlertas = async () => {
    setRegistrando(true);
    setMensaje(null);
    try {
      const resultado = await registrarPushParaZonas(zonasSeleccionadas);
      setMensaje(resultado.mensaje);
    } catch (err) {
      setMensaje((err as Error).message || 'No se pudo registrar el dispositivo.');
    } finally {
      setRegistrando(false);
    }
  };

  return (
    <View style={styles.bloque}>
      <Text style={styles.titulo}>Zonas de interés y alertas</Text>
      <Text style={styles.ayuda}>
        {usuario
          ? 'Las zonas que elijas quedan guardadas en tu cuenta y en este celular para filtrar alertas y recibir notificaciones push.'
          : 'Puedes usar la app sin cuenta. Tus zonas quedan guardadas en este celular para filtrar alertas y recibir notificaciones push.'}
      </Text>

      {cargando ? (
        <ActivityIndicator size="large" color={tema.marca.azul} style={styles.loader} />
      ) : (
        zonas.map((zona) => {
          const seleccionada = zonasSeleccionadas.includes(zona.id_zona);
          return (
            <Pressable
              key={zona.id_zona}
              style={[styles.tarjeta, seleccionada && styles.tarjetaActiva]}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: seleccionada }}
              onPress={() => {
                if (seleccionada && zonasSeleccionadas.length === 1) {
                  setMensaje('Debes tener al menos una zona elegida.');
                  return;
                }
                toggleZona(zona.id_zona).catch((err: Error) =>
                  setMensaje(err.message || 'No se pudo guardar la zona.'),
                );
              }}
            >
              <View style={styles.header}>
                <View style={styles.titulos}>
                  <Text style={styles.codigo}>{zona.id_zona}</Text>
                  <Text style={styles.nombre}>{zona.nombre_zona}</Text>
                </View>
                <BadgeNivel nivel={nivelPredominante(zona.por_nivel)} />
              </View>
              <Text style={styles.meta}>
                Amenaza: {ETIQUETA_AMENAZA[zona.tipo_amenaza] ?? zona.tipo_amenaza} · {zona.inmuebles}{' '}
                inmuebles · Puntaje prom. {zona.puntaje_promedio}
              </Text>
              <Text style={styles.estado}>
                {seleccionada
                  ? usuario
                    ? '✓ Guardada en tu cuenta'
                    : '✓ Elegida en este celular'
                  : 'Toca para elegirla'}
              </Text>
            </Pressable>
          );
        })
      )}

      <Pressable
        style={[styles.boton, registrando && styles.botonDeshabilitado]}
        onPress={onActivarAlertas}
        disabled={registrando}
      >
        <Text style={styles.botonTexto}>
          {registrando ? 'Activando alertas...' : 'Activar alertas en este celular'}
        </Text>
      </Pressable>

      {mensaje ? (
        <View style={styles.cajaMensaje}>
          <Text style={styles.cajaMensajeTexto}>{mensaje}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bloque: { marginTop: 20, marginBottom: 12 },
  titulo: { fontFamily: FUENTES.extrabold, fontSize: 18, color: tema.marca.azul, marginBottom: 4 },
  ayuda: {
    fontFamily: FUENTES.regular,
    fontSize: 14,
    color: tema.marca.gris,
    marginBottom: 12,
    lineHeight: 20,
  },
  loader: { marginVertical: 24 },
  tarjeta: {
    backgroundColor: tema.marca.blanco,
    borderRadius: tema.radio.md,
    borderWidth: 1,
    borderColor: tema.marca.grisClaro,
    padding: 14,
    marginBottom: 10,
  },
  tarjetaActiva: { borderColor: tema.marca.azul, borderWidth: 2 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  titulos: { flex: 1, marginRight: 10 },
  codigo: { fontFamily: FUENTES.extrabold, fontSize: 13, color: tema.marca.azul },
  nombre: { fontFamily: FUENTES.bold, fontSize: 16, color: tema.marca.azul },
  meta: { fontFamily: FUENTES.regular, fontSize: 14, color: tema.marca.gris, marginBottom: 6 },
  estado: { fontFamily: FUENTES.semibold, fontSize: 13, color: tema.marca.azul },
  boton: {
    backgroundColor: tema.marca.amarillo,
    borderRadius: tema.radio.md,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 6,
  },
  botonTexto: { fontFamily: FUENTES.bold, fontSize: 15, color: tema.marca.azul },
  botonDeshabilitado: { opacity: 0.65 },
  cajaMensaje: {
    backgroundColor: tema.marca.grisClaro,
    borderRadius: tema.radio.sm,
    padding: 12,
    marginTop: 10,
  },
  cajaMensajeTexto: { fontFamily: FUENTES.semibold, fontSize: 14, color: tema.marca.azul },
});
