import { Injectable, Logger } from '@nestjs/common';
import { cert, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getMessaging, type Messaging } from 'firebase-admin/messaging';

export type TipoPush = 'alerta_lluvia' | 'aviso';
export type ResultadoEnvio = 'enviada' | 'simulada' | 'fallida';

export const topicZona = (idZona: string) => `zona-${idZona}`;
export const CANAL_PUSH_ALERTAS = 'alertas-riesgo';

/**
 * FCM con firebase-admin. Sin FIREBASE_SERVICE_ACCOUNT trabaja en modo simulado (no envía, registra 'simulada'),
 * así la API corre en local y en el deploy aunque Firebase no esté listo.
 */
@Injectable()
export class FirebaseService {
  private readonly log = new Logger('FCM');
  private messaging: Messaging | null | undefined;

  private m(): Messaging | null {
    if (this.messaging !== undefined) return this.messaging;
    const cuenta = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (!cuenta) {
      this.log.warn('FIREBASE_SERVICE_ACCOUNT vacío: los push quedan como simulados');
      return (this.messaging = null);
    }
    const app: App = getApps()[0] ?? initializeApp({ credential: cert(JSON.parse(cuenta)) });
    return (this.messaging = getMessaging(app));
  }

  get activo() {
    return this.m() !== null;
  }

  async enviarAZona(idZona: string, titulo: string, mensaje: string, tipo: TipoPush): Promise<ResultadoEnvio> {
    const m = this.m();
    if (!m) return 'simulada';
    try {
      const tituloLlamativo = titulo.startsWith('⚠️') ? titulo : `⚠️ ${titulo}`;
      await m.send({
        topic: topicZona(idZona),
        notification: { title: tituloLlamativo, body: mensaje },
        data: { id_zona: idZona, tipo, titulo: tituloLlamativo, mensaje, pantalla: 'alertas' },
        android: {
          priority: 'high',
          notification: {
            channelId: CANAL_PUSH_ALERTAS,
            priority: 'max',
            sound: 'default',
            defaultVibrateTimings: false,
            vibrateTimingsMillis: [0, 350, 200, 350, 200, 500],
            color: '#C62828',
            visibility: 'public',
          },
        },
        apns: {
          headers: { 'apns-priority': '10' },
          payload: {
            aps: {
              sound: 'default',
              'interruption-level': 'time-sensitive',
            },
          },
        },
      });
      return 'enviada';
    } catch (e) {
      this.log.error(`push a ${topicZona(idZona)} falló: ${(e as Error).message}`);
      return 'fallida';
    }
  }

  async suscribir(token: string, zonas: string[]) {
    const m = this.m();
    if (!m) return;
    await Promise.all(zonas.map((z) => m.subscribeToTopic(token, topicZona(z))));
  }

  async desuscribir(token: string, zonas: string[]) {
    const m = this.m();
    if (!m) return;
    await Promise.all(zonas.map((z) => m.unsubscribeFromTopic(token, topicZona(z))));
  }
}
