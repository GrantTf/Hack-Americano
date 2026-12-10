import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { type Permiso, puede, type Rol } from '@territorio/shared';
import { api, establecerTokenMemoria } from '../api';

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
}

interface SesionContextValue {
  cargando: boolean;
  token: string | null;
  usuario: UsuarioSesionApp | null;
  rol: Rol;
  zonasSeleccionadas: string[];
  iniciarSesion: (email: string, password: string) => Promise<void>;
  registrarse: (datos: DatosRegistro) => Promise<void>;
  cerrarSesion: () => Promise<void>;
  toggleZona: (idZona: string) => Promise<void>;
  /** Guarda las zonas en el teléfono y, si hay sesión, en la cuenta (PATCH /yo). */
  establecerZonas: (zonas: string[], opciones?: { sincronizar?: boolean }) => Promise<void>;
  tienePermiso: (permiso: Permiso) => boolean;
}

const SesionContext = createContext<SesionContextValue | null>(null);

/**
 * Las zonas de la cuenta mandan: si la cuenta tiene zonas, reemplazan las del teléfono.
 * Devuelve null si no hay conexión o la cuenta no tiene zonas.
 */
async function leerZonasDeCuenta(): Promise<string[] | null> {
  try {
    const perfil = await api.yo();
    if (perfil.zonas.length === 0) return null;
    await SecureStore.setItemAsync(KEY_ZONAS, JSON.stringify(perfil.zonas));
    return perfil.zonas;
  } catch {
    return null;
  }
}

export function SesionProvider({ children }: { children: React.ReactNode }) {
  const [cargando, setCargando] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [usuario, setUsuario] = useState<UsuarioSesionApp | null>(null);
  const [zonasSeleccionadas, setZonasSeleccionadas] = useState<string[]>(['ZI-01']);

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
          void leerZonasDeCuenta().then((z) => {
            if (z && activo) setZonasSeleccionadas(z);
          });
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
      const zonasCuenta = await leerZonasDeCuenta();
      if (zonasCuenta) setZonasSeleccionadas(zonasCuenta);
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
    async (zonas: string[], opciones?: { sincronizar?: boolean }) => {
      let finales = zonas;
      if (usuario && opciones?.sincronizar !== false) {
        // Primero la cuenta: si la API la rechaza, no cambiamos nada en el teléfono.
        const perfil = await api.actualizarYo({ zonas });
        finales = perfil.zonas;
      }
      setZonasSeleccionadas(finales);
      await SecureStore.setItemAsync(KEY_ZONAS, JSON.stringify(finales));
    },
    [usuario],
  );

  const toggleZona = useCallback(
    async (idZona: string) => {
      const existe = zonasSeleccionadas.includes(idZona);
      if (existe && zonasSeleccionadas.length === 1 && usuario?.rol === 'ciudadano') {
        throw new Error('Deja al menos una zona marcada para seguir recibiendo avisos.');
      }
      const siguientes = existe
        ? zonasSeleccionadas.filter((z) => z !== idZona)
        : [...zonasSeleccionadas, idZona];
      await establecerZonas(siguientes);
    },
    [establecerZonas, zonasSeleccionadas, usuario],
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
