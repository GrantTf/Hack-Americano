import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { FranjaInstitucional } from '@/components/FranjaInstitucional';
import { useSesion } from '@/context/SesionContext';
import { FUENTES, tema } from '@/tema';

export default function CuentaScreen() {
  const {
    usuario,
    rol,
    zonasSeleccionadas,
    iniciarSesion,
    registrarse,
    cerrarSesion,
    tienePermiso,
  } = useSesion();

  const [modo, setModo] = useState<'login' | 'registro'>('login');
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [aceptaNotificaciones, setAceptaNotificaciones] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async () => {
    setError(null);
    if (!email.trim() || !password) {
      setError('Ingresa tu correo y contraseña.');
      return;
    }

    if (modo === 'registro' && !nombre.trim()) {
      setError('Ingresa tu nombre para crear tu cuenta de ciudadano.');
      return;
    }

    setEnviando(true);
    try {
      if (modo === 'login') {
        await iniciarSesion(email, password);
      } else {
        await registrarse({
          email,
          password,
          nombre,
          zonas: zonasSeleccionadas,
          acepta_notificaciones: aceptaNotificaciones,
        });
      }
      setPassword('');
    } catch (err) {
      setError((err as Error).message || 'No se pudo completar la autenticación.');
    } finally {
      setEnviando(false);
    }
  };

  if (usuario) {
    return (
      <View style={styles.root}>
        <ScrollView contentContainerStyle={styles.contenido}>
          <View style={styles.tarjetaPerfil}>
            <Text style={styles.perfilSaludo}>{usuario.nombre}</Text>
            {usuario.email ? <Text style={styles.perfilEmail}>{usuario.email}</Text> : null}
            <View style={styles.badgeRol}>
              <Text style={styles.badgeRolTexto}>Rol: {rol}</Text>
            </View>
          </View>

          <Text style={styles.seccionTitulo}>Accesos habilitados en la app</Text>
          <View style={styles.listaAccesos}>
            <Text style={styles.accesoItem}>• Mapa público de zonas y alertas</Text>
            {tienePermiso('mi_hogar:leer') ? (
              <Text style={styles.accesoItem}>
                • Ficha privada &laquo;Mi hogar&raquo; (ciudadano vinculado)
              </Text>
            ) : null}
            {tienePermiso('inmuebles:leer') ? (
              <Text style={styles.accesoItem}>
                • Capa operativa de inmuebles priorizados en el mapa (funcionario)
              </Text>
            ) : null}
          </View>

          <Pressable style={styles.botonCerrar} onPress={cerrarSesion}>
            <Text style={styles.botonCerrarTexto}>Cerrar sesión</Text>
          </Pressable>
        </ScrollView>
        <FranjaInstitucional />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
        <Text style={styles.titulo}>
          {modo === 'login' ? 'Iniciar sesión' : 'Registro ciudadano'}
        </Text>
        <Text style={styles.subtitulo}>
          {modo === 'login'
            ? 'Ingresa como ciudadano para ver "Mi hogar" o como funcionario para ver los inmuebles en el mapa.'
            : 'Crea una cuenta ciudadana para recibir alertas personalizadas y vincular tu hogar.'}
        </Text>

        <View style={styles.switchModo}>
          <Pressable
            style={[styles.modoBtn, modo === 'login' && styles.modoBtnActivo]}
            onPress={() => {
              setModo('login');
              setError(null);
            }}
          >
            <Text style={[styles.modoTexto, modo === 'login' && styles.modoTextoActivo]}>
              Iniciar sesión
            </Text>
          </Pressable>

          <Pressable
            style={[styles.modoBtn, modo === 'registro' && styles.modoBtnActivo]}
            onPress={() => {
              setModo('registro');
              setError(null);
            }}
          >
            <Text style={[styles.modoTexto, modo === 'registro' && styles.modoTextoActivo]}>
              Registrarme
            </Text>
          </Pressable>
        </View>

        {modo === 'registro' ? (
          <View style={styles.campo}>
            <Text style={styles.label}>Nombre completo</Text>
            <TextInput
              style={styles.input}
              value={nombre}
              onChangeText={setNombre}
              placeholder="Ej. María Gómez"
              placeholderTextColor={tema.marca.gris}
            />
          </View>
        ) : null}

        <View style={styles.campo}>
          <Text style={styles.label}>Correo electrónico</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="correo@territorio.demo"
            placeholderTextColor={tema.marca.gris}
          />
        </View>

        <View style={styles.campo}>
          <Text style={styles.label}>Contraseña</Text>
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="••••••••"
            placeholderTextColor={tema.marca.gris}
          />
        </View>

        {modo === 'registro' ? (
          <View style={styles.filaConsentimiento}>
            <View style={styles.consentimientoTextoWrap}>
              <Text style={styles.label}>Acepto recibir notificaciones (Ley 1581)</Text>
              <Text style={styles.ayudaConsentimiento}>
                Autorizas mensajes sobre tu hogar y alertas en las zonas:{' '}
                {zonasSeleccionadas.join(', ') || 'ninguna'}.
              </Text>
            </View>
            <Switch
              value={aceptaNotificaciones}
              onValueChange={setAceptaNotificaciones}
              trackColor={{ false: tema.marca.grisClaro, true: tema.marca.azul }}
              thumbColor={tema.marca.amarillo}
            />
          </View>
        ) : null}

        {error ? (
          <View style={styles.cajaError}>
            <Text style={styles.cajaErrorTexto}>{error}</Text>
          </View>
        ) : null}

        <Pressable
          style={[styles.botonPrimario, enviando && styles.botonDeshabilitado]}
          onPress={onSubmit}
          disabled={enviando}
        >
          {enviando ? (
            <ActivityIndicator color={tema.marca.blanco} />
          ) : (
            <Text style={styles.botonPrimarioTexto}>
              {modo === 'login' ? 'Entrar' : 'Crear cuenta de ciudadano'}
            </Text>
          )}
        </Pressable>
      </ScrollView>
      <FranjaInstitucional />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: tema.marca.blanco },
  contenido: { padding: 16, paddingBottom: 28 },
  titulo: { fontFamily: FUENTES.black, fontSize: 22, color: tema.marca.azul, marginBottom: 4 },
  subtitulo: {
    fontFamily: FUENTES.regular,
    fontSize: 15,
    color: tema.marca.gris,
    lineHeight: 21,
    marginBottom: 16,
  },
  switchModo: { flexDirection: 'row', gap: 10, marginBottom: 18 },
  modoBtn: {
    flex: 1,
    borderRadius: tema.radio.sm,
    borderWidth: 1,
    borderColor: tema.marca.azul,
    paddingVertical: 10,
    alignItems: 'center',
  },
  modoBtnActivo: { backgroundColor: tema.marca.azul },
  modoTexto: { fontFamily: FUENTES.semibold, fontSize: 14, color: tema.marca.azul },
  modoTextoActivo: { color: tema.marca.blanco },
  campo: { marginBottom: 14 },
  label: { fontFamily: FUENTES.bold, fontSize: 14, color: tema.marca.azul, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: tema.marca.grisClaro,
    borderRadius: tema.radio.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: FUENTES.regular,
    fontSize: 15,
    color: tema.marca.azul,
    backgroundColor: tema.marca.blanco,
  },
  filaConsentimiento: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 16,
    padding: 12,
    borderRadius: tema.radio.md,
    borderWidth: 1,
    borderColor: tema.marca.grisClaro,
  },
  consentimientoTextoWrap: { flex: 1 },
  ayudaConsentimiento: {
    fontFamily: FUENTES.regular,
    fontSize: 13,
    color: tema.marca.gris,
    lineHeight: 18,
  },
  cajaError: {
    borderWidth: 1,
    borderColor: tema.riesgo.critico,
    borderRadius: tema.radio.md,
    padding: 12,
    marginBottom: 14,
  },
  cajaErrorTexto: { fontFamily: FUENTES.semibold, fontSize: 14, color: tema.riesgo.critico },
  botonPrimario: {
    backgroundColor: tema.marca.azul,
    borderRadius: tema.radio.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  botonPrimarioTexto: { fontFamily: FUENTES.semibold, fontSize: 15, color: tema.marca.blanco },
  botonDeshabilitado: { opacity: 0.65 },
  tarjetaPerfil: {
    backgroundColor: tema.marca.azul,
    borderRadius: tema.radio.lg,
    padding: 18,
    marginBottom: 18,
  },
  perfilSaludo: { fontFamily: FUENTES.black, fontSize: 22, color: tema.marca.blanco },
  perfilEmail: { fontFamily: FUENTES.regular, fontSize: 14, color: tema.marca.blanco, marginTop: 4 },
  badgeRol: {
    marginTop: 12,
    alignSelf: 'flex-start',
    backgroundColor: tema.marca.amarillo,
    borderRadius: tema.radio.sm,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeRolTexto: { fontFamily: FUENTES.bold, fontSize: 13, color: tema.marca.azul },
  seccionTitulo: {
    fontFamily: FUENTES.extrabold,
    fontSize: 17,
    color: tema.marca.azul,
    marginBottom: 10,
  },
  listaAccesos: {
    borderWidth: 1,
    borderColor: tema.marca.grisClaro,
    borderRadius: tema.radio.md,
    padding: 14,
    gap: 8,
    marginBottom: 20,
  },
  accesoItem: { fontFamily: FUENTES.regular, fontSize: 15, color: tema.marca.gris },
  botonCerrar: {
    borderWidth: 1.5,
    borderColor: tema.riesgo.critico,
    borderRadius: tema.radio.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  botonCerrarTexto: { fontFamily: FUENTES.bold, fontSize: 15, color: tema.riesgo.critico },
});
