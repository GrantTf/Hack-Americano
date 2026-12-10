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

  /**
   * Push a una zona. Si hay celulares registrados en la zona, se envía directo a sus tokens
   * (no depende de que la suscripción al topic haya funcionado); si no hay, se usa el topic.
   * Devuelve los tokens que FCM marcó como inválidos para borrarlos.
   */
  async enviarAZona(
    idZona: string,
    titulo: string,
    mensaje: string,
    tipo: TipoPush,
    tokens: string[] = [],
  ): Promise<{ estado: ResultadoEnvio; invalidos: string[]; entregados: number }> {
    const m = this.m();
    if (!m) return { estado: 'simulada', invalidos: [], entregados: 0 };
    const tituloLlamativo = titulo.startsWith('⚠️') ? titulo : `⚠️ ${titulo}`;
    const base = {
      notification: { title: tituloLlamativo, body: mensaje },
      data: { id_zona: idZona, tipo, titulo: tituloLlamativo, mensaje, pantalla: 'alertas' },
      android: {
        priority: 'high' as const,
        notification: {
          channelId: CANAL_PUSH_ALERTAS,
          priority: 'max' as const,
          sound: 'default',
          defaultVibrateTimings: false,
          vibrateTimingsMillis: [0, 350, 200, 350, 200, 500],
          color: '#C62828',
          visibility: 'public' as const,
        },
      },
      apns: {
        headers: { 'apns-priority': '10' },
        payload: { aps: { sound: 'default', 'interruption-level': 'time-sensitive' } },
      },
    };
    try {
      if (!tokens.length) {
        await m.send({ ...base, topic: topicZona(idZona) });
        return { estado: 'enviada', invalidos: [], entregados: 0 };
      }
      const invalidos: string[] = [];
      let entregados = 0;
      for (let i = 0; i < tokens.length; i += 500) {
        const lote = tokens.slice(i, i + 500);
        const r = await m.sendEachForMulticast({ ...base, tokens: lote });
        entregados += r.successCount;
        r.responses.forEach((resp, j) => {
          if (resp.success) return;
          const codigo = resp.error?.code ?? '';
          this.log.warn(`push a token de ${idZona} falló: ${codigo} ${resp.error?.message ?? ''}`);
          if (codigo === 'messaging/registration-token-not-registered' || codigo === 'messaging/invalid-registration-token') {
            invalidos.push(lote[j]);
          }
        });
      }
      return { estado: entregados > 0 ? 'enviada' : 'fallida', invalidos, entregados };
    } catch (e) {
      this.log.error(`push a ${topicZona(idZona)} falló: ${(e as Error).message}`);
      return { estado: 'fallida', invalidos: [], entregados: 0 };
    }
  }

  async suscribir(token: string, zonas: string[]) {
    const m = this.m();
    if (!m) return;
    const r = await Promise.all(zonas.map((z) => m.subscribeToTopic(token, topicZona(z))));
    r.forEach((x, i) => {
      if (x.failureCount) this.log.warn(`suscripción a ${topicZona(zonas[i])} falló: ${x.errors[0]?.error.code}`);
    });
  }

  async desuscribir(token: string, zonas: string[]) {
    const m = this.m();
    if (!m) return;
    await Promise.all(zonas.map((z) => m.unsubscribeFromTopic(token, topicZona(z))));
  }
}
