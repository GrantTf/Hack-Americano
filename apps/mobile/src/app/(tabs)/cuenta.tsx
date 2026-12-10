import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ErrorCliente, type Zona } from '@territorio/shared';
import { api } from '@/api';
import { FranjaInstitucional } from '@/components/FranjaInstitucional';
import { VerificarCorreo } from '@/components/VerificarCorreo';
import { useSesion } from '@/context/SesionContext';
import { CONTENEDOR, FUENTES, tema } from '@/tema';

export default function CuentaScreen() {
  const {
    usuario,
    rol,
    zonasSeleccionadas,
    iniciarSesion,
    registrarse,
    restablecerContrasena,
    cerrarSesion,
    tienePermiso,
    establecerZonas,
    toggleZona,
  } = useSesion();

  const [modo, setModo] = useState<'login' | 'registro' | 'recuperar'>('login');
  const [correoVerificado, setCorreoVerificado] = useState(false);
  const [tokenVerificacion, setTokenVerificacion] = useState<string | undefined>();

  const cambiarModo = (m: 'login' | 'registro' | 'recuperar') => {
    setModo(m);
    setError(null);
    setCorreoVerificado(false);
    setTokenVerificacion(undefined);
  };
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [aceptaNotificaciones, setAceptaNotificaciones] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verPassword, setVerPassword] = useState(false);

  // Preferencias de la cuenta (igual que "Mis zonas de interés y notificaciones" en la web).
  const [zonasDisponibles, setZonasDisponibles] = useState<Zona[]>([]);
  const [zonasPerfil, setZonasPerfil] = useState<string[]>([]);
  const [aceptaPerfil, setAceptaPerfil] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensajePerfil, setMensajePerfil] = useState<string | null>(null);

  useEffect(() => {
    let activo = true;
    api
      .zonas()
      .then((z) => activo && setZonasDisponibles(z))
      .catch(() => {});
    if (usuario) {
      api
        .yo()
        .then((p) => {
          if (!activo) return;
          setZonasPerfil(p.zonas);
          setAceptaPerfil(p.acepta_notificaciones);
        })
        .catch(() => {});
    }
    return () => {
      activo = false;
    };
  }, [usuario]);

  const toggleZonaPerfil = (id: string) =>
    setZonasPerfil((prev) => (prev.includes(id) ? prev.filter((z) => z !== id) : [...prev, id]));

  const onGuardarPerfil = async () => {
    if (zonasPerfil.length === 0) {
      setMensajePerfil('Elige al menos una zona.');
      return;
    }
    setGuardando(true);
    setMensajePerfil(null);
    try {
      const p = await api.actualizarYo({ zonas: zonasPerfil, acepta_notificaciones: aceptaPerfil });
      await establecerZonas(p.zonas).catch(() => undefined);
      setMensajePerfil('Preferencias de zonas y notificaciones actualizadas.');
    } catch (err) {
      setMensajePerfil((err as Error).message || 'No fue posible guardar tus preferencias.');
    } finally {
      setGuardando(false);
    }
  };

  const onSubmit = async () => {
    setError(null);
    if (!email.trim() || !password) {
      setError('Ingresa tu correo y contraseña.');
      return;
    }

    if (modo === 'registro' && zonasSeleccionadas.length === 0) {
      setError('Elige al menos una zona para recibir alertas.');
      return;
    }

    if (modo === 'registro' && !nombre.trim()) {
      setError('Ingresa tu nombre para crear tu cuenta de ciudadano.');
      return;
    }

    if (modo !== 'login' && password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.');
      return;
    }

    setEnviando(true);
    try {
      if (modo === 'login') {
        await iniciarSesion(email, password);
      } else if (modo === 'recuperar') {
        if (!tokenVerificacion) throw new Error('El envío de correos no está activo. Pide ayuda a un administrador.');
        await restablecerContrasena(email, tokenVerificacion, password);
      } else {
        await registrarse({
          email,
          password,
          nombre,
          zonas: zonasSeleccionadas,
          acepta_notificaciones: aceptaNotificaciones,
          token_verificacion: tokenVerificacion,
        });
      }
      setPassword('');
    } catch (err) {
      // Mismos mensajes que la web (sección 8 de la identidad visual).
      if (err instanceof ErrorCliente && err.status === 429) {
        setError('Demasiados intentos. Espera un minuto y vuelve a intentar.');
      } else if (modo === 'login' && err instanceof ErrorCliente && (err.status === 401 || err.status === 400)) {
        setError('Correo o contraseña incorrectos.');
      } else {
        setError((err as Error).message || 'No se pudo completar la autenticación.');
      }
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

          {rol === 'ciudadano' ? (
            <View style={styles.tarjetaPreferencias}>
              <Text style={styles.seccionTitulo}>Mis zonas de interés y notificaciones</Text>
              <View style={styles.listaZonas}>
                {zonasDisponibles.map((z) => {
                  const activa = zonasPerfil.includes(z.id_zona);
                  return (
                    <Pressable
                      key={z.id_zona}
                      onPress={() => toggleZonaPerfil(z.id_zona)}
                      style={[styles.chipZona, activa && styles.chipZonaActiva]}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: activa }}
                    >
                      <Text style={[styles.chipZonaTexto, activa && styles.chipZonaTextoActivo]}>
                        {activa ? '✓ ' : ''}
                        {z.id_zona} · {z.nombre_zona}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <View style={styles.filaConsentimiento}>
                <View style={styles.consentimientoTextoWrap}>
                  <Text style={styles.label}>Acepto recibir notificaciones (Ley 1581)</Text>
                  <Text style={styles.ayudaConsentimiento}>
                    Puedes retirar la autorización cuando quieras. Sin ella no te llegan mensajes sobre tu
                    hogar.
                  </Text>
                </View>
                <Switch
                  value={aceptaPerfil}
                  onValueChange={setAceptaPerfil}
                  trackColor={{ false: tema.marca.grisClaro, true: tema.marca.azul }}
                  thumbColor={tema.marca.amarillo}
                />
              </View>
              {mensajePerfil ? <Text style={styles.mensajePerfil}>{mensajePerfil}</Text> : null}
              <Pressable
                style={[styles.botonPrimario, guardando && styles.botonDeshabilitado]}
                onPress={onGuardarPerfil}
                disabled={guardando}
              >
                <Text style={styles.botonPrimarioTexto}>
                  {guardando ? 'Guardando...' : 'Guardar preferencias'}
                </Text>
              </Pressable>
            </View>
          ) : null}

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
        <View style={styles.encabezado}>
          <View style={styles.encabezadoFila}>
            <View style={styles.logoCaja}>
              <Image
                source={require('../../../assets/images/logo-ungrd.png')}
                style={styles.logo}
                resizeMode="contain"
                accessibilityLabel="UNGRD"
              />
            </View>
            <View>
              <Text style={styles.encabezadoMarca}>GeoVigía</Text>
              <Text style={styles.encabezadoProyecto}>Proyecto UNGRD · Ley 1523 de 2012</Text>
            </View>
          </View>
          <Text style={styles.titulo}>
            {modo === 'login' ? 'Iniciar sesión' : modo === 'registro' ? 'Registro ciudadano' : 'Cambiar contraseña'}
          </Text>
          <Text style={styles.subtitulo}>
            {modo === 'recuperar'
              ? 'Te enviamos un código a tu correo y con él creas una contraseña nueva.'
              : modo === 'login'
              ? 'Ingresa como ciudadano para ver "Mi hogar" o como funcionario para ver los inmuebles en el mapa.'
              : 'Crea una cuenta ciudadana para recibir alertas personalizadas y vincular tu hogar.'}
          </Text>
          <View style={styles.encabezadoFranja} />
        </View>

        <View style={styles.switchModo}>
          <Pressable
            style={[styles.modoBtn, modo === 'login' && styles.modoBtnActivo]}
            onPress={() => cambiarModo('login')}
          >
            <Text style={[styles.modoTexto, modo === 'login' && styles.modoTextoActivo]}>
              Iniciar sesión
            </Text>
          </Pressable>

          <Pressable
            style={[styles.modoBtn, modo === 'registro' && styles.modoBtnActivo]}
            onPress={() => cambiarModo('registro')}
          >
            <Text style={[styles.modoTexto, modo === 'registro' && styles.modoTextoActivo]}>
              Registrarme
            </Text>
          </Pressable>
        </View>

        {modo !== 'login' && !correoVerificado ? (
          <VerificarCorreo
            proposito={modo === 'registro' ? 'registro' : 'recuperar'}
            onVerificado={(correo, token) => {
              setEmail(correo);
              setTokenVerificacion(token);
              setCorreoVerificado(true);
            }}
          />
        ) : (
          <>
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
            editable={modo === 'login'}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="correo@territorio.demo"
            placeholderTextColor={tema.marca.gris}
          />
        </View>

        <View style={styles.campo}>
          <Text style={styles.label}>{modo === 'login' ? 'Contraseña' : 'Contraseña nueva (mínimo 8)'}</Text>
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!verPassword}
            placeholder="••••••••"
            placeholderTextColor={tema.marca.gris}
          />
          <Pressable
            onPress={() => setVerPassword((v) => !v)}
            accessibilityRole="button"
            style={styles.verPassword}
          >
            <Text style={styles.verPasswordTexto}>
              {verPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            </Text>
          </Pressable>
        </View>

        {modo === 'registro' ? (
          <View style={styles.campo}>
            <Text style={styles.label}>Zonas de las que quieres recibir alertas</Text>
            <View style={styles.listaZonas}>
              {zonasDisponibles.map((z) => {
                const activa = zonasSeleccionadas.includes(z.id_zona);
                return (
                  <Pressable
                    key={z.id_zona}
                    onPress={() => toggleZona(z.id_zona).catch(() => undefined)}
                    style={[styles.chipZona, activa && styles.chipZonaActiva]}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: activa }}
                  >
                    <Text style={[styles.chipZonaTexto, activa && styles.chipZonaTextoActivo]}>
                      {activa ? '✓ ' : ''}
                      {z.id_zona} · {z.nombre_zona}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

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
              {modo === 'login' ? 'Entrar' : modo === 'registro' ? 'Crear cuenta de ciudadano' : 'Guardar y entrar'}
            </Text>
          )}
        </Pressable>
          </>
        )}

        {modo === 'login' ? (
          <Pressable onPress={() => cambiarModo('recuperar')} style={styles.olvide}>
            <Text style={styles.olvideTexto}>Olvidé mi contraseña</Text>
          </Pressable>
        ) : null}
      </ScrollView>
      <FranjaInstitucional />
    </View>
  );
}

const styles = StyleSheet.create({
  olvide: { alignItems: 'center', marginTop: 16 },
  olvideTexto: { fontFamily: FUENTES.semibold, fontSize: 14, color: tema.marca.azul, textDecorationLine: 'underline' },
  root: { flex: 1, backgroundColor: tema.marca.blanco },
  contenido: CONTENEDOR,
  encabezado: {
    backgroundColor: tema.marca.azul,
    borderRadius: tema.radio.lg,
    paddingHorizontal: 18,
    paddingTop: 18,
    marginBottom: 18,
    overflow: 'hidden',
  },
  encabezadoFila: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 },
  logoCaja: { backgroundColor: tema.marca.blanco, borderRadius: 6, padding: 4 },
  logo: { width: 28, height: 42 },
  encabezadoMarca: {
    fontFamily: FUENTES.extrabold,
    fontSize: 12,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: tema.marca.amarillo,
    marginBottom: 6,
  },
  encabezadoProyecto: {
    fontFamily: FUENTES.semibold,
    fontSize: 11,
    color: tema.marca.amarillo,
  },
  encabezadoFranja: {
    height: 6,
    backgroundColor: tema.marca.amarillo,
    marginHorizontal: -18,
  },
  titulo: { fontFamily: FUENTES.black, fontSize: 22, color: tema.marca.blanco, marginBottom: 4 },
  subtitulo: {
    fontFamily: FUENTES.regular,
    fontSize: 15,
    color: tema.marca.blanco,
    lineHeight: 21,
    marginBottom: 16,
  },
  verPassword: { alignSelf: 'flex-end', paddingVertical: 8, minHeight: 44, justifyContent: 'center' },
  verPasswordTexto: { fontFamily: FUENTES.semibold, fontSize: 14, color: tema.marca.azul },
  tarjetaPreferencias: {
    borderWidth: 1,
    borderColor: tema.marca.grisClaro,
    borderRadius: tema.radio.md,
    padding: 14,
    marginBottom: 20,
  },
  listaZonas: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  chipZona: {
    borderWidth: 1,
    borderColor: tema.marca.grisClaro,
    borderRadius: tema.radio.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
    minHeight: 40,
    justifyContent: 'center',
  },
  chipZonaActiva: { borderColor: tema.marca.azul, borderWidth: 2 },
  chipZonaTexto: { fontFamily: FUENTES.regular, fontSize: 14, color: tema.marca.gris },
  chipZonaTextoActivo: { fontFamily: FUENTES.bold, color: tema.marca.azul },
  mensajePerfil: { fontFamily: FUENTES.semibold, fontSize: 14, color: tema.marca.azul, marginBottom: 10 },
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
    minHeight: 48,
    justifyContent: 'center',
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
