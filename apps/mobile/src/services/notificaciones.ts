import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { api } from '../api';
import { tema } from '../tema';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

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

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('alertas-riesgo', {
      name: 'Alertas de riesgo por zona',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: tema.marca.azul,
    });
  }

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
