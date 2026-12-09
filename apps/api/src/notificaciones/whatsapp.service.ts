import { Injectable, Logger } from '@nestjs/common';
import type { ResultadoEnvio } from './firebase.service.js';

/**
 * WhatsApp Cloud API con el número de prueba de Meta (bonus).
 * Privacidad: NUNCA se escribe al teléfono del hogar (está enmascarado y es dato personal);
 * solo a los celulares del equipo en TELEFONOS_PRUEBA. Sin configuración queda 'simulada'.
 * Nota: fuera de la ventana de 24 h, Meta solo deja enviar plantillas aprobadas.
 */
@Injectable()
export class WhatsappService {
  private readonly log = new Logger('WhatsApp');

  async enviarAPrueba(texto: string): Promise<ResultadoEnvio> {
    const token = process.env.WHATSAPP_TOKEN;
    const phoneId = process.env.WHATSAPP_PHONE_ID;
    const destinos = (process.env.TELEFONOS_PRUEBA ?? '').split(',').map((t) => t.trim()).filter(Boolean);
    if (!token || !phoneId || !destinos.length) return 'simulada';
    const version = process.env.WHATSAPP_API_VERSION ?? 'v23.0';
    const resultados = await Promise.all(destinos.map(async (to) => {
      const r = await fetch(`https://graph.facebook.com/${version}/${phoneId}/messages`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'text', text: { body: texto } }),
      }).catch((e: Error) => ({ ok: false, status: 0, text: async () => e.message }));
      if (!r.ok) this.log.error(`envío falló (${r.status}): ${(await r.text()).slice(0, 200)}`);
      return r.ok;
    }));
    return resultados.some(Boolean) ? 'enviada' : 'fallida';
  }
}
