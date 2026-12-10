import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ErrorCliente, type MiHogar } from '@territorio/shared';
import { api } from '@/api';
import { BadgeNivel } from '@/components/BadgeNivel';
import { FranjaInstitucional } from '@/components/FranjaInstitucional';
import { useSesion } from '@/context/SesionContext';
import { CONTENEDOR, FUENTES, tema } from '@/tema';

export default function MiHogarScreen() {
  const { tienePermiso } = useSesion();
  const permitido = tienePermiso('mi_hogar:leer');

  const [hogar, setHogar] = useState<MiHogar | null>(null);
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);
  const [sinVinculo, setSinVinculo] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cargarMiHogar = useCallback(async () => {
    if (!permitido) {
      setCargando(false);
      return;
    }

    try {
      setError(null);
      setSinVinculo(false);
      const data = await api.miHogar();
      setHogar(data);
    } catch (err) {
      if (err instanceof ErrorCliente && (err.status === 404 || err.cuerpo?.codigo === 'NO_ENCONTRADO')) {
        setSinVinculo(true);
      } else {
        setError((err as Error).message || 'No fue posible consultar la ficha de tu hogar.');
      }
    } finally {
      setCargando(false);
      setRefrescando(false);
    }
  }, [permitido]);

  useEffect(() => {
    if (!permitido) return;
    let activo = true;
    api
      .miHogar()
      .then((data) => {
        if (!activo) return;
        setError(null);
        setSinVinculo(false);
        setHogar(data);
      })
      .catch((err) => {
        if (!activo) return;
        if (err instanceof ErrorCliente && (err.status === 404 || err.cuerpo?.codigo === 'NO_ENCONTRADO')) {
          setSinVinculo(true);
        } else {
          setError((err as Error).message || 'No fue posible consultar la ficha de tu hogar.');
        }
      })
      .finally(() => {
        if (activo) setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, [permitido]);

  if (!permitido) {
    return (
      <View style={styles.root}>
        <View style={styles.centrado}>
          <Text style={styles.titulo}>Mi hogar</Text>
          <Text style={styles.cuerpo}>
            Esta sección es para ciudadanos. Inicia sesión con tu cuenta de ciudadano para verla.
          </Text>
        </View>
        <FranjaInstitucional />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.contenido}
        refreshControl={
          <RefreshControl
            refreshing={refrescando}
            onRefresh={() => {
              setRefrescando(true);
              cargarMiHogar();
            }}
            tintColor={tema.marca.azul}
          />
        }
      >
        <Text style={styles.titulo}>Mi hogar</Text>
        <Text style={styles.subtitulo}>
          Información privada de tu vivienda. Nadie más fuera del equipo técnico municipal puede
          consultarla (Ley 1581 de 2012).
        </Text>

        {cargando ? (
          <ActivityIndicator size="large" color={tema.marca.azul} style={styles.loader} />
        ) : sinVinculo ? (
          <View style={styles.cajaAviso}>
            <Text style={styles.cajaAvisoTitulo}>Todavía no vemos tu vivienda</Text>
            <Text style={styles.cuerpo}>
              Las zonas que eliges en Cuenta son para recibir avisos; no son tu casa. Para ver la
              ficha de tu vivienda, la alcaldía tiene que confirmar tu dirección y asociarla a tu
              cuenta. Mientras eso pasa, recibes los avisos de las zonas que marques.
            </Text>
          </View>
        ) : error ? (
          <View style={styles.cajaError}>
            <Text style={styles.cajaErrorTexto}>{error}</Text>
          </View>
        ) : hogar ? (
          <>
            <View style={styles.tarjetaResumen}>
              <Text style={styles.zonaLabel}>
                Zona {hogar.zona.id_zona} · {hogar.zona.nombre_zona}
              </Text>
              <View style={styles.filaPuntaje}>
                <Text style={styles.puntajeGrande}>{Math.round(hogar.puntaje)}/100</Text>
                <BadgeNivel nivel={hogar.nivel} grande />
              </View>
              <Text style={styles.explicacionTexto}>{hogar.explicacion.texto}</Text>
            </View>

            <Text style={styles.seccionTitulo}>¿Por qué tienes este nivel?</Text>
            <View style={styles.bloqueFactores}>
              <Text style={styles.resumenComponentes}>
                Amenaza: {hogar.explicacion.amenaza} pts · Física: {hogar.explicacion.fisica} pts ·
                Social: {hogar.explicacion.social} pts
              </Text>
              {(hogar.explicacion.detalle ?? []).slice(0, 5).map((factor, idx) => (
                <View key={`${factor.variable}-${idx}`} style={styles.filaFactor}>
                  <Text style={styles.factorNombre}>{factor.variable}</Text>
                  <Text style={styles.factorValor}>
                    {factor.puntos}/{factor.max} pts
                  </Text>
                </View>
              ))}
            </View>

            <Text style={styles.seccionTitulo}>¿Qué debes hacer?</Text>
            {(hogar.que_hacer ?? []).map((accion, idx) => (
              <View key={idx} style={styles.itemAccion}>
                <View style={styles.bulletNumero}>
                  <Text style={styles.bulletTexto}>{idx + 1}</Text>
                </View>
                <Text style={styles.accionTexto}>{accion}</Text>
              </View>
            ))}
          </>
        ) : null}
      </ScrollView>
      <FranjaInstitucional />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: tema.marca.blanco },
  contenido: CONTENEDOR,
  centrado: { flex: 1, padding: 24, justifyContent: 'center' },
  titulo: { fontFamily: FUENTES.black, fontSize: 22, color: tema.marca.azul, marginBottom: 4 },
  subtitulo: {
    fontFamily: FUENTES.regular,
    fontSize: 15,
    color: tema.marca.gris,
    lineHeight: 21,
    marginBottom: 16,
  },
  cuerpo: { fontFamily: FUENTES.regular, fontSize: 15, color: tema.marca.gris, lineHeight: 21 },
  loader: { marginVertical: 24 },
  cajaAviso: { backgroundColor: tema.marca.grisClaro, borderRadius: tema.radio.md, padding: 16 },
  cajaAvisoTitulo: {
    fontFamily: FUENTES.bold,
    fontSize: 16,
    color: tema.marca.azul,
    marginBottom: 6,
  },
  cajaError: {
    borderWidth: 1,
    borderColor: tema.riesgo.critico,
    borderRadius: tema.radio.md,
    padding: 12,
  },
  cajaErrorTexto: { fontFamily: FUENTES.semibold, fontSize: 14, color: tema.riesgo.critico },
  tarjetaResumen: {
    backgroundColor: tema.marca.blanco,
    borderRadius: tema.radio.lg,
    borderWidth: 1,
    borderColor: tema.marca.grisClaro,
    padding: 16,
    marginBottom: 18,
  },
  zonaLabel: { fontFamily: FUENTES.bold, fontSize: 14, color: tema.marca.azul, marginBottom: 8 },
  filaPuntaje: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  puntajeGrande: { fontFamily: FUENTES.extrabold, fontSize: 34, color: tema.marca.azul },
  explicacionTexto: {
    fontFamily: FUENTES.regular,
    fontSize: 15,
    color: tema.marca.gris,
    lineHeight: 22,
  },
  seccionTitulo: {
    fontFamily: FUENTES.extrabold,
    fontSize: 18,
    color: tema.marca.azul,
    marginBottom: 10,
  },
  bloqueFactores: {
    borderRadius: tema.radio.md,
    borderWidth: 1,
    borderColor: tema.marca.grisClaro,
    padding: 14,
    marginBottom: 18,
  },
  resumenComponentes: {
    fontFamily: FUENTES.semibold,
    fontSize: 13,
    color: tema.marca.azul,
    marginBottom: 10,
  },
  filaFactor: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: tema.marca.grisClaro,
  },
  factorNombre: { fontFamily: FUENTES.regular, fontSize: 14, color: tema.marca.gris },
  factorValor: { fontFamily: FUENTES.bold, fontSize: 14, color: tema.marca.azul },
  itemAccion: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 10,
    backgroundColor: tema.marca.blanco,
    borderWidth: 1,
    borderColor: tema.marca.grisClaro,
    borderRadius: tema.radio.md,
    padding: 12,
  },
  bulletNumero: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: tema.marca.azul,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bulletTexto: { fontFamily: FUENTES.bold, fontSize: 13, color: tema.marca.blanco },
  accionTexto: {
    flex: 1,
    fontFamily: FUENTES.regular,
    fontSize: 15,
    color: tema.marca.gris,
    lineHeight: 21,
  },
});
