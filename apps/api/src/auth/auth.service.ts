import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcrypt';
import type { Explicacion, MiHogar, Nivel, Perfil, RespuestaLogin, TipoAmenaza } from '@territorio/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import type { usuarios } from '../generated/prisma/client.js';
import { conflicto, invalido, noAutorizado, noEncontrado } from '../comun/errores.js';
import type { CambioPerfilDto, RegistroDto } from './dto.js';
import { CodigosService } from './codigos.service.js';
import type { UsuarioJwt } from './usuario-jwt.js';
import { num } from '../comun/numeros.js';
import { consultarZonas } from '../comun/zonas.js';
import { queHacer } from './que-hacer.js';

export const RONDAS_BCRYPT = 10;

export function aPerfil(u: usuarios): Perfil {
  return {
    id: u.id_usuario, email: u.email, nombre: u.nombre, rol: u.rol as Perfil['rol'],
    id_hogar: u.id_hogar, zonas: u.zonas, acepta_notificaciones: u.acepta_notificaciones,
  };
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly codigos: CodigosService,
  ) {}

  /** Con correo configurado, crear cuenta exige haber verificado el correo con el código. */
  private get exigeCodigo(): boolean {
    return Boolean(process.env.SMTP_USER && process.env.SMTP_PASSWORD);
  }

  private firmar(u: usuarios): RespuestaLogin {
    // El rol se lee de la base en cada login (roles-permisos.md).
    const payload: UsuarioJwt = { sub: u.id_usuario, rol: u.rol as UsuarioJwt['rol'], ...(u.id_hogar ? { id_hogar: u.id_hogar } : {}) };
    return { token: this.jwt.sign(payload), usuario: { id: u.id_usuario, nombre: u.nombre ?? u.email, rol: payload.rol } };
  }

  async login(email: string, password: string): Promise<RespuestaLogin> {
    const u = await this.prisma.usuarios.findUnique({ where: { email: email.toLowerCase() } });
    if (!u || !u.activo || !(await bcrypt.compare(password, u.password_hash))) {
      throw noAutorizado('Correo o contraseña incorrectos');
    }
    return this.firmar(u);
  }

  /** Solo crea ciudadanos: funcionario y admin no se crean por aquí. */
  async registro(d: RegistroDto): Promise<RespuestaLogin> {
    const email = d.email.trim().toLowerCase();
    if (this.exigeCodigo) {
      if (!d.token_verificacion) throw invalido('Primero verifica tu correo con el código que te enviamos');
      if (this.codigos.leerPermiso(d.token_verificacion, 'registro') !== email) {
        throw invalido('El correo no coincide con el que verificaste');
      }
    }
    if (await this.prisma.usuarios.findUnique({ where: { email } })) throw conflicto('Ese correo ya está registrado');
    const zonas = await this.validarZonas(d.zonas, true);
    const u = await this.prisma.usuarios.create({
      data: {
        email, nombre: d.nombre, rol: 'ciudadano', zonas, acepta_notificaciones: d.acepta_notificaciones,
        password_hash: await bcrypt.hash(d.password, RONDAS_BCRYPT),
      },
    });
    return this.firmar(u);
  }

  /** "Olvidé mi contraseña": cambia la contraseña con el permiso del código y deja la sesión iniciada. */
  async restablecer(token: string, password: string): Promise<RespuestaLogin> {
    const email = this.codigos.leerPermiso(token, 'recuperar');
    const u = await this.prisma.usuarios.findUnique({ where: { email } });
    if (!u || !u.activo) throw noAutorizado('La cuenta no está activa');
    const actualizado = await this.prisma.usuarios.update({
      where: { id_usuario: u.id_usuario },
      data: { password_hash: await bcrypt.hash(password, RONDAS_BCRYPT) },
    });
    return this.firmar(actualizado);
  }

  async yo(id: number): Promise<Perfil> {
    const u = await this.prisma.usuarios.findUnique({ where: { id_usuario: id } });
    if (!u || !u.activo) throw noAutorizado();
    return aPerfil(u);
  }

  async actualizarYo(id: number, c: CambioPerfilDto): Promise<Perfil> {
    let zonas: string[] | undefined;
    if (c.zonas) {
      const actual = await this.prisma.usuarios.findUnique({ where: { id_usuario: id }, select: { rol: true } });
      if (!actual) throw noEncontrado('Usuario no encontrado');
      // Un ciudadano siempre queda con al menos una zona: sin zonas no le llega ninguna alerta.
      zonas = await this.validarZonas(c.zonas, actual.rol === 'ciudadano');
    }
    const u = await this.prisma.usuarios.update({
      where: { id_usuario: id },
      data: { nombre: c.nombre, zonas, acepta_notificaciones: c.acepta_notificaciones },
    }).catch(() => { throw noEncontrado('Usuario no encontrado'); });
    return aPerfil(u);
  }

  /** Ficha del hogar propio del ciudadano. 404 si no está vinculado (roles-permisos.md). */
  async miHogar(id: number): Promise<MiHogar> {
    const u = await this.prisma.usuarios.findUnique({
      where: { id_usuario: id },
      select: { id_hogar: true, hogar: { select: { inmueble: { select: { id_zona: true, tipo_amenaza: true, puntaje: true } } } } },
    });
    const inm = u?.hogar?.inmueble;
    if (!u?.id_hogar || !inm?.puntaje || !inm.id_zona) throw noEncontrado('Tu cuenta no está vinculada a un hogar');
    const [zona] = await consultarZonas(this.prisma, inm.id_zona);
    const nivel = inm.puntaje.nivel as Nivel;
    return {
      nivel, puntaje: num(inm.puntaje.puntaje), explicacion: inm.puntaje.factores as unknown as Explicacion,
      que_hacer: queHacer((inm.tipo_amenaza ?? zona.tipo_amenaza) as TipoAmenaza, nivel), zona,
    };
  }

  /** Quita repetidas y espacios, verifica que existan y devuelve la lista limpia. */
  private async validarZonas(zonas: string[], minimoUna: boolean): Promise<string[]> {
    const limpias = [...new Set(zonas.map((z) => z.trim()).filter(Boolean))];
    if (minimoUna && limpias.length === 0) throw invalido('Elige al menos una zona para recibir avisos');
    if (!limpias.length) return limpias;
    const n = await this.prisma.zonas_amenaza.count({ where: { id_zona: { in: limpias } } });
    if (n !== limpias.length) throw invalido('Alguna zona no existe');
    return limpias;
  }
}
