import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { type Permiso, puede, type Rol } from '@territorio/shared';
import { api, establecerTokenMemoria } from '../api';
import { actualizarZonasDelDispositivo } from '../services/notificaciones';

const KEY_TOKEN = 'tp_jwt_token';
const KEY_USUARIO = 'tp_usuario_sesion';
const KEY_ZONAS = 'tp_zonas_interes';

export interface UsuarioSesionApp {
  id: number;
  nombre: string;
  email?: string;
  rol: Rol;
}

export interface DatosRegistro {
  email: string;
  password: string;
  nombre: string;
  zonas: string[];
  acepta_notificaciones: boolean;
  /** Permiso del código de correo (obligatorio cuando la API tiene correo configurado). */
  token_verificacion?: string;
}

interface SesionContextValue {
  cargando: boolean;
  token: string | null;
  usuario: UsuarioSesionApp | null;
  rol: Rol;
  zonasSeleccionadas: string[];
  iniciarSesion: (email: string, password: string) => Promise<void>;
  registrarse: (datos: DatosRegistro) => Promise<void>;
  /** "Olvidé mi contraseña": guarda la nueva contraseña con el permiso del código y deja la sesión iniciada. */
  restablecerContrasena: (email: string, tokenVerificacion: string, password: string) => Promise<void>;
  cerrarSesion: () => Promise<void>;
  toggleZona: (idZona: string) => Promise<void>;
  establecerZonas: (zonas: string[]) => Promise<void>;
  tienePermiso: (permiso: Permiso) => boolean;
}

const SesionContext = createContext<SesionContextValue | null>(null);

/** Zonas guardadas en la cuenta (GET /yo). null si no hay sesión válida o la API falla. */
async function leerZonasDeLaCuenta(): Promise<string[] | null> {
  try {
    const perfil = await api.yo();
    return Array.isArray(perfil.zonas) ? perfil.zonas : null;
  } catch {
    return null;
  }
}

export function SesionProvider({ children }: { children: React.ReactNode }) {
  const [cargando, setCargando] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [usuario, setUsuario] = useState<UsuarioSesionApp | null>(null);
  const [zonasSeleccionadas, setZonasSeleccionadas] = useState<string[]>([]);

  useEffect(() => {
    let activo = true;

    async function restaurarSesion() {
      try {
        const [tokenGuardado, usuarioGuardado, zonasGuardadas] = await Promise.all([
          SecureStore.getItemAsync(KEY_TOKEN),
          SecureStore.getItemAsync(KEY_USUARIO),
          SecureStore.getItemAsync(KEY_ZONAS),
        ]);

        if (!activo) return;

        if (tokenGuardado && usuarioGuardado) {
          const parsedUser = JSON.parse(usuarioGuardado) as UsuarioSesionApp;
          establecerTokenMemoria(tokenGuardado);
          setToken(tokenGuardado);
          setUsuario(parsedUser);
          // Las zonas de la cuenta mandan sobre las del celular.
          const zonasCuenta = await leerZonasDeLaCuenta();
          if (!activo) return;
          if (zonasCuenta) {
            setZonasSeleccionadas(zonasCuenta);
            await SecureStore.setItemAsync(KEY_ZONAS, JSON.stringify(zonasCuenta));
            return;
          }
        }

        if (zonasGuardadas) {
          const parsedZonas = JSON.parse(zonasGuardadas) as string[];
          if (Array.isArray(parsedZonas) && parsedZonas.length > 0) {
            setZonasSeleccionadas(parsedZonas);
          }
        }
      } catch {
        // Continúa como usuario anónimo
      } finally {
        if (activo) setCargando(false);
      }
    }

    restaurarSesion();
    return () => {
      activo = false;
    };
  }, []);

  const persistirSesion = useCallback(async (nuevoToken: string, nuevoUsuario: UsuarioSesionApp) => {
    establecerTokenMemoria(nuevoToken);
    setToken(nuevoToken);
    setUsuario(nuevoUsuario);
    await Promise.all([
      SecureStore.setItemAsync(KEY_TOKEN, nuevoToken),
      SecureStore.setItemAsync(KEY_USUARIO, JSON.stringify(nuevoUsuario)),
    ]);
  }, []);

  const iniciarSesion = useCallback(
    async (email: string, password: string) => {
      const resp = await api.login(email.trim(), password);
      const user: UsuarioSesionApp = {
        id: resp.usuario.id,
        nombre: resp.usuario.nombre,
        email: email.trim(),
        rol: resp.usuario.rol,
      };
      await persistirSesion(resp.token, user);
      const zonasCuenta = await leerZonasDeLaCuenta();
      if (zonasCuenta && zonasCuenta.length > 0) {
        setZonasSeleccionadas(zonasCuenta);
        await SecureStore.setItemAsync(KEY_ZONAS, JSON.stringify(zonasCuenta));
      } else if (zonasCuenta && zonasSeleccionadas.length > 0) {
        await api.actualizarYo({ zonas: zonasSeleccionadas }).catch(() => undefined);
      }
    },
    [persistirSesion, zonasSeleccionadas],
  );

  const restablecerContrasena = useCallback(
    async (email: string, tokenVerificacion: string, password: string) => {
      const resp = await api.restablecer(tokenVerificacion, password);
      await persistirSesion(resp.token, {
        id: resp.usuario.id,
        nombre: resp.usuario.nombre,
        email: email.trim(),
        rol: resp.usuario.rol,
      });
      const zonasCuenta = await leerZonasDeLaCuenta();
      if (zonasCuenta && zonasCuenta.length > 0) {
        setZonasSeleccionadas(zonasCuenta);
        await SecureStore.setItemAsync(KEY_ZONAS, JSON.stringify(zonasCuenta));
      }
    },
    [persistirSesion],
  );

  const registrarse = useCallback(
    async (datos: DatosRegistro) => {
      const resp = await api.registro({
        email: datos.email.trim(),
        password: datos.password,
        nombre: datos.nombre.trim(),
        zonas: datos.zonas,
        acepta_notificaciones: datos.acepta_notificaciones,
        token_verificacion: datos.token_verificacion,
      });

      const user: UsuarioSesionApp = {
        id: resp.usuario.id,
        nombre: resp.usuario.nombre ?? datos.nombre.trim(),
        email: datos.email.trim(),
        rol: resp.usuario.rol ?? 'ciudadano',
      };

      await persistirSesion(resp.token, user);

      if (datos.zonas.length > 0) {
        setZonasSeleccionadas(datos.zonas);
        await SecureStore.setItemAsync(KEY_ZONAS, JSON.stringify(datos.zonas));
      }
    },
    [persistirSesion],
  );

  const cerrarSesion = useCallback(async () => {
    establecerTokenMemoria(null);
    setToken(null);
    setUsuario(null);
    await Promise.all([
      SecureStore.deleteItemAsync(KEY_TOKEN),
      SecureStore.deleteItemAsync(KEY_USUARIO),
    ]);
  }, []);

  const establecerZonas = useCallback(
    async (zonas: string[]) => {
      const anteriores = zonasSeleccionadas;
      setZonasSeleccionadas(zonas);
      await SecureStore.setItemAsync(KEY_ZONAS, JSON.stringify(zonas));
      if (token) {
        try {
          await api.actualizarYo({ zonas });
        } catch (err) {
          // Si la cuenta no se pudo actualizar, se deshace el cambio para no mostrar algo que no quedó guardado.
          setZonasSeleccionadas(anteriores);
          await SecureStore.setItemAsync(KEY_ZONAS, JSON.stringify(anteriores));
          throw err;
        }
      }
      await actualizarZonasDelDispositivo(zonas).catch(() => undefined);
    },
    [token, zonasSeleccionadas],
  );

  const toggleZona = useCallback(
    async (idZona: string) => {
      const existe = zonasSeleccionadas.includes(idZona);
      const siguientes = existe
        ? zonasSeleccionadas.filter((z) => z !== idZona)
        : [...zonasSeleccionadas, idZona];
      await establecerZonas(siguientes);
    },
    [establecerZonas, zonasSeleccionadas],
  );

  const rol: Rol = usuario?.rol ?? 'anonimo';
  const tienePermiso = useCallback((permiso: Permiso) => puede(rol, permiso), [rol]);

  const valor = useMemo<SesionContextValue>(
    () => ({
      cargando,
      token,
      usuario,
      rol,
      zonasSeleccionadas,
      iniciarSesion,
      registrarse,
      restablecerContrasena,
      cerrarSesion,
      toggleZona,
      establecerZonas,
      tienePermiso,
    }),
    [
      cargando,
      token,
      usuario,
      rol,
      zonasSeleccionadas,
      iniciarSesion,
      registrarse,
      restablecerContrasena,
      cerrarSesion,
      toggleZona,
      establecerZonas,
      tienePermiso,
    ],
  );

  return <SesionContext.Provider value={valor}>{children}</SesionContext.Provider>;
}

export function useSesion(): SesionContextValue {
  const ctx = useContext(SesionContext);
  if (!ctx) {
    throw new Error('useSesion debe usarse dentro de SesionProvider');
  }
  return ctx;
}
