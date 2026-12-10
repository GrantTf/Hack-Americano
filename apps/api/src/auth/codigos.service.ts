import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomInt, timingSafeEqual } from 'node:crypto';
import nodemailer, { type Transporter } from 'nodemailer';
import { conflicto, invalido } from '../comun/errores.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { secretoJwt } from './secreto.js';

/*
 * Código de verificación por correo (registro y "olvidé mi contraseña").
 * 1) POST /auth/codigo         → guarda el código cifrado (vence en 10 min) y lo envía por correo.
 * 2) POST /auth/codigo/verificar → si es correcto devuelve un permiso temporal (15 min).
 * 3) POST /auth/registro o /auth/restablecer usan ese permiso para crear o cambiar la contraseña.
 * El correo sale por SMTP de Gmail con SMTP_USER y SMTP_PASSWORD (contraseña de aplicación).
 */

export type Proposito = 'registro' | 'recuperar';

const VENCE_MIN = 10;
const MAX_INTENTOS = 5;
const PERMISO_MIN = 15;

interface FilaCodigo {
  codigo_hash: string;
  intentos: number;
  vence_en: Date;
}

interface PermisoVerificacion {
  tipo: 'verificacion';
  email: string;
  proposito: Proposito;
}

@Injectable()
export class CodigosService {
  private readonly logger = new Logger(CodigosService.name);
  private tablaLista = false;
  private transporte: Transporter | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  private async asegurarTabla(): Promise<void> {
    if (this.tablaLista) return;
    await this.prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS codigos_verificacion (
        email       text NOT NULL,
        proposito   text NOT NULL CHECK (proposito IN ('registro','recuperar')),
        codigo_hash text NOT NULL,
        intentos    int  NOT NULL DEFAULT 0,
        vence_en    timestamptz NOT NULL,
        creado_en   timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (email, proposito)
      )`);
    this.tablaLista = true;
  }

  private hash(email: string, codigo: string): string {
    return createHash('sha256').update(`${secretoJwt()}:${email}:${codigo}`).digest('hex');
  }

  private correo(): Transporter {
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASSWORD?.replace(/\s+/g, '');
    if (!user || !pass) {
      throw new HttpException(
        { error: 'El envío de correos no está configurado todavía', codigo: 'INVALIDO' },
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
    this.transporte ??= nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: Number(process.env.SMTP_PORT || 465),
      secure: true,
      auth: { user, pass },
    });
    return this.transporte;
  }

  /** Crea y envía el código. En "recuperar" responde igual exista o no la cuenta (no revela correos). */
  async enviar(emailCrudo: string, proposito: Proposito): Promise<{ ok: true; vence_en_min: number }> {
    const email = emailCrudo.trim().toLowerCase();
    const existe = await this.prisma.usuarios.findUnique({ where: { email }, select: { activo: true } });
    if (proposito === 'registro' && existe) throw conflicto('Ese correo ya está registrado. Inicia sesión.');
    if (proposito === 'recuperar' && !existe?.activo) return { ok: true, vence_en_min: VENCE_MIN };

    const transporte = this.correo();
    await this.asegurarTabla();
    const codigo = String(randomInt(0, 1_000_000)).padStart(6, '0');
    const venceEn = new Date(Date.now() + VENCE_MIN * 60_000);
    await this.prisma.$executeRaw`
      INSERT INTO codigos_verificacion (email, proposito, codigo_hash, intentos, vence_en)
      VALUES (${email}, ${proposito}, ${this.hash(email, codigo)}, 0, ${venceEn})
      ON CONFLICT (email, proposito)
      DO UPDATE SET codigo_hash = EXCLUDED.codigo_hash, intentos = 0, vence_en = EXCLUDED.vence_en, creado_en = now()`;

    const asunto = proposito === 'registro' ? 'Tu código para crear la cuenta' : 'Tu código para cambiar la contraseña';
    try {
      await transporte.sendMail({
        from: `GeoVigía <${process.env.SMTP_USER}>`,
        to: email,
        subject: `${codigo} es ${asunto.toLowerCase()} en GeoVigía`,
        text: `Tu código es ${codigo}. Vence en ${VENCE_MIN} minutos.\n\nSi no lo pediste, ignora este correo.`,
        html:
          `<p>${asunto}:</p><p style="font-size:28px;font-weight:bold;letter-spacing:6px">${codigo}</p>` +
          `<p>Vence en ${VENCE_MIN} minutos. Si no lo pediste, ignora este correo.</p>`,
      });
    } catch (err) {
      this.logger.warn(`No se pudo enviar el correo: ${(err as Error).message}`);
      throw new HttpException(
        { error: 'No pudimos enviar el correo. Intenta de nuevo en un momento.', codigo: 'INVALIDO' },
        HttpStatus.BAD_GATEWAY,
      );
    }
    return { ok: true, vence_en_min: VENCE_MIN };
  }

  /** Revisa el código. Si es correcto lo borra y devuelve un permiso temporal firmado. */
  async verificar(emailCrudo: string, proposito: Proposito, codigo: string): Promise<{ token_verificacion: string }> {
    const email = emailCrudo.trim().toLowerCase();
    await this.asegurarTabla();
    const [fila] = await this.prisma.$queryRaw<FilaCodigo[]>`
      SELECT codigo_hash, intentos, vence_en FROM codigos_verificacion
      WHERE email = ${email} AND proposito = ${proposito}`;
    if (!fila || fila.vence_en.getTime() < Date.now()) throw invalido('El código venció. Pide uno nuevo.');
    if (fila.intentos >= MAX_INTENTOS) throw invalido('Demasiados intentos. Pide un código nuevo.');

    const esperado = Buffer.from(fila.codigo_hash, 'hex');
    const recibido = Buffer.from(this.hash(email, codigo.trim()), 'hex');
    if (!timingSafeEqual(esperado, recibido)) {
      await this.prisma.$executeRaw`
        UPDATE codigos_verificacion SET intentos = intentos + 1 WHERE email = ${email} AND proposito = ${proposito}`;
      throw invalido('El código no es correcto.');
    }

    await this.prisma.$executeRaw`DELETE FROM codigos_verificacion WHERE email = ${email} AND proposito = ${proposito}`;
    const permiso: PermisoVerificacion = { tipo: 'verificacion', email, proposito };
    return { token_verificacion: this.jwt.sign(permiso, { expiresIn: `${PERMISO_MIN}m` }) };
  }

  /** Lee el permiso temporal y devuelve el correo verificado. */
  leerPermiso(token: string, proposito: Proposito): string {
    try {
      const p = this.jwt.verify<PermisoVerificacion>(token);
      if (p.tipo === 'verificacion' && p.proposito === proposito && p.email) return p.email;
    } catch {
      // cae al error de abajo
    }
    throw invalido('La verificación del correo venció. Vuelve a pedir el código.');
  }
}
