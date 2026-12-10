import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { api } from '../api';

export const CANAL_PUSH_ALERTAS = 'alertas-riesgo';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export async function asegurarCanalPush(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CANAL_PUSH_ALERTAS, {
    name: 'Alertas prioritarias de riesgo',
    description: 'Alertas oficiales de GeoVigía (UNGRD) por lluvia y emergencias en tus zonas.',
    importance: Notifications.AndroidImportance.MAX,
    sound: 'default',
    enableVibrate: true,
    vibrationPattern: [0, 350, 200, 350, 200, 500],
    enableLights: true,
    lightColor: '#C62828',
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
  });
}

export interface ResultadoRegistroPush {
  ok: boolean;
  tokenFcm?: string;
  mensaje: string;
}

export async function registrarPushParaZonas(zonas: string[]): Promise<ResultadoRegistroPush> {
  if (zonas.length === 0) {
    return {
      ok: false,
      mensaje: 'Selecciona al menos una zona antes de activar las alertas.',
    };
  }

  await asegurarCanalPush();

  if (!Device.isDevice) {
    return {
      ok: false,
      mensaje: 'Las notificaciones push reales requieren un dispositivo físico Android.',
    };
  }

  const permisosActuales = await Notifications.getPermissionsAsync();
  let estadoFinal = permisosActuales.status;

  if (estadoFinal !== 'granted') {
    const solicitud = await Notifications.requestPermissionsAsync();
    estadoFinal = solicitud.status;
  }

  if (estadoFinal !== 'granted') {
    return {
      ok: false,
      mensaje: 'Permiso de notificaciones denegado. Puedes activarlo en los ajustes del celular.',
    };
  }

  const devicePushToken = await Notifications.getDevicePushTokenAsync();
  const tokenFcm = String(devicePushToken.data);
  const plataforma: 'android' | 'ios' = Platform.OS === 'ios' ? 'ios' : 'android';

  await api.registrarDispositivo({
    token_fcm: tokenFcm,
    plataforma,
    zonas,
  });

  return {
    ok: true,
    tokenFcm,
    mensaje: `Alertas activadas para ${zonas.join(', ')}.`,
  };
}

/**
 * Si el celular ya tiene permiso de notificaciones, vuelve a registrar el dispositivo con las
 * zonas nuevas sin preguntar nada. Así el push sigue llegando de las zonas que el usuario eligió.
 */
export async function actualizarZonasDelDispositivo(zonas: string[]): Promise<void> {
  if (zonas.length === 0 || !Device.isDevice) return;
  const permisos = await Notifications.getPermissionsAsync();
  if (permisos.status !== 'granted') return;
  const token = await Notifications.getDevicePushTokenAsync();
  await api.registrarDispositivo({
    token_fcm: String(token.data),
    plataforma: Platform.OS === 'ios' ? 'ios' : 'android',
    zonas,
  });
}
