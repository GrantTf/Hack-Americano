import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcrypt';
import type { Perfil, RespuestaLogin } from '@territorio/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import type { usuarios } from '../generated/prisma/client.js';
import { conflicto, invalido, noAutorizado, noEncontrado } from '../comun/errores.js';
import type { CambioPerfilDto, RegistroDto } from './dto.js';
import type { UsuarioJwt } from './usuario-jwt.js';

export const RONDAS_BCRYPT = 10;

export function aPerfil(u: usuarios): Perfil {
  return {
    id: u.id_usuario, email: u.email, nombre: u.nombre, rol: u.rol as Perfil['rol'],
    id_hogar: u.id_hogar, zonas: u.zonas, acepta_notificaciones: u.acepta_notificaciones,
  };
}

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService, private readonly jwt: JwtService) {}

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
    const email = d.email.toLowerCase();
    if (await this.prisma.usuarios.findUnique({ where: { email } })) throw conflicto('Ese correo ya está registrado');
    await this.validarZonas(d.zonas);
    const u = await this.prisma.usuarios.create({
      data: {
        email, nombre: d.nombre, rol: 'ciudadano', zonas: d.zonas, acepta_notificaciones: d.acepta_notificaciones,
        password_hash: await bcrypt.hash(d.password, RONDAS_BCRYPT),
      },
    });
    return this.firmar(u);
  }

  async yo(id: number): Promise<Perfil> {
    const u = await this.prisma.usuarios.findUnique({ where: { id_usuario: id } });
    if (!u || !u.activo) throw noAutorizado();
    return aPerfil(u);
  }

  async actualizarYo(id: number, c: CambioPerfilDto): Promise<Perfil> {
    if (c.zonas) await this.validarZonas(c.zonas);
    const u = await this.prisma.usuarios.update({
      where: { id_usuario: id },
      data: { nombre: c.nombre, zonas: c.zonas, acepta_notificaciones: c.acepta_notificaciones },
    }).catch(() => { throw noEncontrado('Usuario no encontrado'); });
    return aPerfil(u);
  }

  private async validarZonas(zonas: string[]) {
    if (!zonas.length) return;
    const n = await this.prisma.zonas_amenaza.count({ where: { id_zona: { in: zonas } } });
    if (n !== new Set(zonas).size) throw invalido('Alguna zona no existe');
  }
}
