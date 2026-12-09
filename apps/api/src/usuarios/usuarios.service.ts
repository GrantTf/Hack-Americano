import { Injectable } from '@nestjs/common';
import bcrypt from 'bcrypt';
import type { Pagina, UsuarioAdmin } from '@territorio/shared';
import type { usuarios } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { aPerfil, RONDAS_BCRYPT } from '../auth/auth.service.js';
import { conflicto, invalido, noEncontrado } from '../comun/errores.js';
import type { CambioUsuarioDto, CrearUsuarioDto, FiltrosUsuariosDto } from './dto.js';

const aAdmin = (u: usuarios): UsuarioAdmin => ({ ...aPerfil(u), activo: u.activo, creado_en: u.creado_en.toISOString() });

@Injectable()
export class UsuariosService {
  constructor(private readonly prisma: PrismaService) {}

  async listar(f: FiltrosUsuariosDto): Promise<Pagina<UsuarioAdmin>> {
    const where = f.rol ? { rol: f.rol } : {};
    const [datos, total] = await Promise.all([
      this.prisma.usuarios.findMany({ where, orderBy: { id_usuario: 'asc' }, skip: (f.pagina - 1) * f.por_pagina, take: f.por_pagina }),
      this.prisma.usuarios.count({ where }),
    ]);
    return { datos: datos.map(aAdmin), total, pagina: f.pagina, por_pagina: f.por_pagina };
  }

  async crear(d: CrearUsuarioDto): Promise<UsuarioAdmin> {
    const email = d.email.toLowerCase();
    if (await this.prisma.usuarios.findUnique({ where: { email } })) throw conflicto('Ese correo ya está registrado');
    const u = await this.prisma.usuarios.create({
      data: { email, nombre: d.nombre, rol: d.rol, password_hash: await bcrypt.hash(d.password, RONDAS_BCRYPT) },
    });
    return aAdmin(u);
  }

  async cambiar(id: number, c: CambioUsuarioDto): Promise<UsuarioAdmin> {
    const actual = await this.prisma.usuarios.findUnique({ where: { id_usuario: id } });
    if (!actual) throw noEncontrado('Usuario no encontrado');
    const rol = c.rol ?? actual.rol;
    let idHogar = c.id_hogar === undefined ? actual.id_hogar : c.id_hogar;
    if (rol !== 'ciudadano') {
      if (c.id_hogar) throw invalido('Solo un ciudadano se puede vincular a un hogar');
      idHogar = null; // la base exige id_hogar solo en ciudadanos
    }
    if (idHogar && !(await this.prisma.hogares.findUnique({ where: { id_hogar: idHogar }, select: { id_hogar: true } }))) {
      throw invalido('Ese hogar no existe');
    }
    const u = await this.prisma.usuarios.update({
      where: { id_usuario: id },
      data: { rol, activo: c.activo, id_hogar: idHogar },
    });
    return aAdmin(u);
  }
}
