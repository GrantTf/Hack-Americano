import { Injectable, Logger } from '@nestjs/common';
import { cert, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getMessaging, type Messaging } from 'firebase-admin/messaging';

export type TipoPush = 'alerta_lluvia' | 'aviso';
export type ResultadoEnvio = 'enviada' | 'simulada' | 'fallida';

export const topicZona = (idZona: string) => `zona-${idZona}`;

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
      await m.send({
        topic: topicZona(idZona),
        notification: { title: titulo, body: mensaje },
        data: { id_zona: idZona, tipo },
        android: { priority: 'high', notification: { channelId: 'alertas' } },
        apns: { payload: { aps: { sound: 'default' } } },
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
