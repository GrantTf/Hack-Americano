import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { ErrorCliente, type PropositoCodigo } from '@territorio/shared';
import { api } from '@/api';
import { FUENTES, tema } from '@/tema';

interface Props {
  proposito: PropositoCodigo;
  /** token es undefined cuando la API todavía no tiene correo configurado (se sigue sin código). */
  onVerificado: (email: string, token: string | undefined) => void;
}

/** Escribir el correo, recibir un código de 6 números y escribirlo. */
export function VerificarCorreo({ proposito, onVerificado }: Props) {
  const [email, setEmail] = useState('');
  const [codigo, setCodigo] = useState('');
  const [enviado, setEnviado] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pedir() {
    setError(null);
    if (!email.trim().includes('@')) {
      setError('Escribe un correo válido.');
      return;
    }
    setCargando(true);
    try {
      await api.pedirCodigo(email.trim(), proposito);
      setEnviado(true);
    } catch (err) {
      if (err instanceof ErrorCliente && err.status === 503) {
        onVerificado(email.trim(), undefined);
      } else if (err instanceof ErrorCliente && err.status === 429) {
        setError('Pediste muchos códigos. Espera un rato.');
      } else {
        setError((err as Error).message || 'No pudimos enviar el código.');
      }
    } finally {
      setCargando(false);
    }
  }

  async function verificar() {
    setError(null);
    setCargando(true);
    try {
      const r = await api.verificarCodigo(email.trim(), proposito, codigo);
      onVerificado(email.trim(), r.token_verificacion);
    } catch (err) {
      setError((err as Error).message || 'El código no es correcto.');
    } finally {
      setCargando(false);
    }
  }

  return (
    <View>
      {!enviado ? (
        <View style={styles.campo}>
          <Text style={styles.label}>Tu correo</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="correo@ejemplo.com"
            placeholderTextColor={tema.marca.gris}
          />
          <Text style={styles.ayuda}>Te enviamos un código de 6 números. Vence en 10 minutos.</Text>
        </View>
      ) : (
        <View style={styles.campo}>
          <Text style={styles.label}>Código que llegó a {email}</Text>
          <TextInput
            style={[styles.input, styles.inputCodigo]}
            value={codigo}
            onChangeText={(t) => setCodigo(t.replace(/\D/g, '').slice(0, 6))}
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            autoComplete="one-time-code"
            placeholder="123456"
            placeholderTextColor={tema.marca.gris}
          />
          <Pressable onPress={() => void pedir()}>
            <Text style={styles.enlace}>¿No llegó? Revisa spam o pide otro</Text>
          </Pressable>
        </View>
      )}

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Pressable
        style={[styles.boton, (cargando || (enviado && codigo.length !== 6)) && styles.botonOff]}
        disabled={cargando || (enviado && codigo.length !== 6)}
        onPress={() => void (enviado ? verificar() : pedir())}
      >
        {cargando ? (
          <ActivityIndicator color={tema.marca.blanco} />
        ) : (
          <Text style={styles.botonTexto}>{enviado ? 'Continuar' : 'Enviarme el código'}</Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  campo: { marginBottom: 14 },
  label: { fontFamily: FUENTES.bold, fontSize: 14, color: tema.marca.azul, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: tema.marca.grisClaro,
    borderRadius: tema.radio.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: FUENTES.regular,
    fontSize: 16,
    color: tema.marca.gris,
    backgroundColor: tema.marca.blanco,
  },
  inputCodigo: { textAlign: 'center', fontSize: 26, letterSpacing: 8, fontFamily: FUENTES.bold },
  ayuda: { fontFamily: FUENTES.regular, fontSize: 13, color: tema.marca.gris, marginTop: 6 },
  enlace: { fontFamily: FUENTES.semibold, fontSize: 13, color: tema.marca.azul, marginTop: 8 },
  error: { fontFamily: FUENTES.semibold, fontSize: 13, color: tema.riesgo.critico, marginBottom: 10 },
  boton: {
    backgroundColor: tema.marca.azul,
    borderRadius: tema.radio.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  botonOff: { opacity: 0.6 },
  botonTexto: { fontFamily: FUENTES.bold, fontSize: 15, color: tema.marca.blanco },
});
