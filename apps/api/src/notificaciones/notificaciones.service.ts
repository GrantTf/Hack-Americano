import { ConflictException, Injectable } from '@nestjs/common';
import type { CanalNotificacion, Notificacion } from '@territorio/shared';
import type { notificaciones } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { invalido, noEncontrado } from '../comun/errores.js';
import { FirebaseService, type TipoPush } from './firebase.service.js';
import type { FiltrosNotificacionesDto, NotificarHogarDto, NotificarZonaDto, RegistroDispositivoDto } from './dto.js';

export const aNotificacion = (n: notificaciones): Notificacion => ({
  ...n, tipo: n.tipo as Notificacion['tipo'], canal: n.canal as CanalNotificacion,
  estado: n.estado as Notificacion['estado'], creado_en: n.creado_en.toISOString(),
});

const CANAL: Record<string, CanalNotificacion> = {
  SMS: 'sms', Llamada: 'llamada', 'Visita presencial': 'visita',
};

@Injectable()
export class NotificacionesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly fcm: FirebaseService,
  ) {}

  private async validarZonas(zonas: string[]) {
    const n = await this.prisma.zonas_amenaza.count({ where: { id_zona: { in: zonas } } });
    if (n !== new Set(zonas).size) throw invalido('Alguna zona no existe');
  }

  async registrarDispositivo(d: RegistroDispositivoDto, usuario?: { sub: number }) {
    await this.validarZonas(d.zonas);
    const previo = await this.prisma.dispositivos_fcm.findUnique({ where: { token_fcm: d.token_fcm } });
    const u = usuario
      ? await this.prisma.usuarios.findUnique({ where: { id_usuario: usuario.sub }, select: { id_usuario: true, id_hogar: true } })
      : null;
    await this.prisma.dispositivos_fcm.upsert({
      where: { token_fcm: d.token_fcm },
      create: { token_fcm: d.token_fcm, plataforma: d.plataforma, zonas: d.zonas, id_usuario: u?.id_usuario, id_hogar: u?.id_hogar },
      update: { plataforma: d.plataforma, zonas: d.zonas, ...(u ? { id_usuario: u.id_usuario, id_hogar: u.id_hogar } : {}) },
    });
    const quitar = (previo?.zonas ?? []).filter((z) => !d.zonas.includes(z));
    await this.fcm.desuscribir(d.token_fcm, quitar);
    await this.fcm.suscribir(d.token_fcm, d.zonas);
    return { ok: true as const, zonas: d.zonas, push: this.fcm.activo ? 'activo' : 'simulado' };
  }

  async borrarDispositivo(token: string) {
    const previo = await this.prisma.dispositivos_fcm.findUnique({ where: { token_fcm: token } });
    if (!previo) throw noEncontrado('Dispositivo no registrado');
    await this.fcm.desuscribir(token, previo.zonas);
    await this.prisma.dispositivos_fcm.delete({ where: { token_fcm: token } });
    return { ok: true as const };
  }

  /** Push al topic de la zona y registro en `notificaciones`. Las alertas por zona no piden consentimiento. */
  async notificarZona(d: NotificarZonaDto, motivo = 'aviso_funcionario', tipo: TipoPush = 'aviso'): Promise<Notificacion> {
    if (!(await this.prisma.zonas_amenaza.findUnique({ where: { id_zona: d.id_zona }, select: { id_zona: true } }))) {
      throw noEncontrado('Zona no encontrada');
    }
    // Celulares que eligieron esta zona: se les envía directo (más confiable que solo el topic).
    const dispositivos = await this.prisma.dispositivos_fcm.findMany({
      where: { zonas: { has: d.id_zona } },
      select: { token_fcm: true },
    });
    const { estado, invalidos } = await this.fcm.enviarAZona(
      d.id_zona, d.titulo, d.mensaje, tipo, dispositivos.map((x) => x.token_fcm),
    );
    if (invalidos.length) {
      await this.prisma.dispositivos_fcm.deleteMany({ where: { token_fcm: { in: invalidos } } });
    }
    const n = await this.prisma.notificaciones.create({
      data: { tipo: 'zona', canal: 'push', id_zona: d.id_zona, motivo, titulo: d.titulo, mensaje: d.mensaje, estado },
    });
    return aNotificacion(n);
  }

  /** Mensaje a un hogar: solo si acepta_notificaciones = true (Ley 1581). Si no, 409 y queda registrado. */
  async notificarHogar(d: NotificarHogarDto): Promise<Notificacion> {
    const h = await this.prisma.hogares.findUnique({
      where: { id_hogar: d.id_hogar },
      select: { id_hogar: true, acepta_notificaciones: true, canal_contacto_preferido: true, inmueble: { select: { id_zona: true } } },
    });
    if (!h) throw noEncontrado('Hogar no encontrado');
    const canal = CANAL[h.canal_contacto_preferido ?? ''] ?? 'sms';
    const base = { tipo: 'hogar', canal, id_hogar: h.id_hogar, id_zona: h.inmueble.id_zona, motivo: 'mensaje_funcionario', titulo: d.titulo, mensaje: d.mensaje };

    if (!h.acepta_notificaciones) {
      const n = await this.prisma.notificaciones.create({ data: { ...base, estado: 'bloqueada_sin_consentimiento' } });
      throw new ConflictException({
        error: 'El hogar no aceptó recibir notificaciones', codigo: 'INVALIDO', id_notificacion: n.id_notificacion,
      });
    }
    // Registro interno de aviso al hogar (sin envío externo por WhatsApp).
    return aNotificacion(await this.prisma.notificaciones.create({ data: { ...base, estado: 'enviada' } }));
  }

  async historial(f: FiltrosNotificacionesDto): Promise<Notificacion[]> {
    const filas = await this.prisma.notificaciones.findMany({
      where: { id_zona: f.id_zona, tipo: f.tipo, estado: f.estado },
      orderBy: { creado_en: 'desc' },
      take: 200,
    });
    return filas.map(aNotificacion);
  }
}
