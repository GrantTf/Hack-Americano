import { Body, Controller, Get, Injectable, Param, ParseIntPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength, MinLength, ValidateIf } from 'class-validator';
import type { CandidatoHogar, SolicitudHogar } from '@territorio/shared';
import { JwtAuthGuard, LimiteReporte, Permisos, PermisosGuard, UsuarioActual, type UsuarioJwt } from '../auth/index.js';
import { invalido, noEncontrado } from '../comun/errores.js';
import { PrismaService } from '../prisma/prisma.service.js';

/*
 * "Mi hogar": el ciudadano escribe la dirección de su casa y un admin la confirma.
 * Tabla solicitudes_hogar (docs/sdd/contracts/db.sql). Una sola solicitud pendiente por persona.
 */

export class NuevaSolicitudHogarDto {
  @ApiProperty({ example: 'Calle 45 # 12-30' }) @IsString() @MinLength(5) @MaxLength(160) direccion: string;
  @ApiPropertyOptional({ example: 'La Esperanza' }) @IsOptional() @IsString() @MaxLength(80) barrio?: string;
  @ApiPropertyOptional({ description: 'Viene en el recibo del predial' }) @IsOptional() @IsString() @MaxLength(40) codigo_predial?: string;
}

export class ResolverSolicitudDto {
  @ApiProperty({ enum: ['aprobar', 'rechazar'] }) @IsIn(['aprobar', 'rechazar']) accion: 'aprobar' | 'rechazar';
  @ApiPropertyOptional() @ValidateIf((o: ResolverSolicitudDto) => o.accion === 'aprobar') @IsString() @MinLength(1) id_hogar?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(300) nota?: string;
}

export class FiltroSolicitudesDto {
  @ApiPropertyOptional({ enum: ['pendiente', 'aprobada', 'rechazada'] })
  @IsOptional() @IsIn(['pendiente', 'aprobada', 'rechazada']) estado?: 'pendiente' | 'aprobada' | 'rechazada';
}

interface FilaSolicitud {
  id_solicitud: number; id_usuario: number; email: string; nombre: string | null;
  direccion: string; barrio: string | null; codigo_predial: string | null;
  estado: SolicitudHogar['estado']; id_hogar: string | null; nota: string | null;
  creado_en: Date; resuelto_en: Date | null;
}

const aSolicitud = (f: FilaSolicitud): SolicitudHogar => ({
  id_solicitud: f.id_solicitud, id_usuario: f.id_usuario, email: f.email, nombre: f.nombre,
  direccion: f.direccion, barrio: f.barrio, codigo_predial: f.codigo_predial, estado: f.estado,
  id_hogar: f.id_hogar, nota: f.nota,
  creado_en: f.creado_en.toISOString(), resuelto_en: f.resuelto_en ? f.resuelto_en.toISOString() : null,
});

@Injectable()
export class SolicitudesHogarService {
  constructor(private readonly prisma: PrismaService) {}

  private async leer(where: { id_usuario?: number; id_solicitud?: number; estado?: string }): Promise<FilaSolicitud[]> {
    return this.prisma.$queryRaw<FilaSolicitud[]>`
      SELECT s.*, u.email, u.nombre FROM solicitudes_hogar s JOIN usuarios u USING (id_usuario)
      WHERE (${where.id_usuario ?? null}::int IS NULL OR s.id_usuario = ${where.id_usuario ?? null}::int)
        AND (${where.id_solicitud ?? null}::int IS NULL OR s.id_solicitud = ${where.id_solicitud ?? null}::int)
        AND (${where.estado ?? null}::text IS NULL OR s.estado = ${where.estado ?? null}::text)
      ORDER BY s.creado_en DESC LIMIT 200`;
  }

  async mia(idUsuario: number): Promise<SolicitudHogar | null> {
    const [f] = await this.leer({ id_usuario: idUsuario });
    return f ? aSolicitud(f) : null;
  }

  async crear(idUsuario: number, d: NuevaSolicitudHogarDto): Promise<SolicitudHogar> {
    const u = await this.prisma.usuarios.findUnique({ where: { id_usuario: idUsuario }, select: { id_hogar: true, rol: true } });
    if (!u || u.rol !== 'ciudadano') throw invalido('Solo las cuentas de ciudadano pueden vincular un hogar');
    if (u.id_hogar) throw invalido('Tu cuenta ya tiene un hogar vinculado');
    const direccion = d.direccion.trim();
    const barrio = d.barrio?.trim() || null;
    const predial = d.codigo_predial?.trim() || null;
    // Si ya hay una pendiente se actualiza en vez de crear otra.
    await this.prisma.$executeRaw`
      INSERT INTO solicitudes_hogar (id_usuario, direccion, barrio, codigo_predial)
      VALUES (${idUsuario}, ${direccion}, ${barrio}, ${predial})
      ON CONFLICT (id_usuario) WHERE estado = 'pendiente'
      DO UPDATE SET direccion = EXCLUDED.direccion, barrio = EXCLUDED.barrio,
                    codigo_predial = EXCLUDED.codigo_predial, creado_en = now()`;
    return (await this.mia(idUsuario))!;
  }

  async listar(estado?: string): Promise<SolicitudHogar[]> {
    return (await this.leer({ estado })).map(aSolicitud);
  }

  /** Hogares que se parecen a lo que escribió la persona: primero por código predial, luego por dirección y barrio. */
  async candidatos(idSolicitud: number): Promise<CandidatoHogar[]> {
    const [s] = await this.leer({ id_solicitud: idSolicitud });
    if (!s) throw noEncontrado('Solicitud no encontrada');
    const texto = `%${s.direccion.replace(/[#%_]/g, ' ').trim().split(/\s+/).slice(0, 3).join('%')}%`;
    return this.prisma.$queryRaw<CandidatoHogar[]>`
      SELECT h.id_hogar, i.id_inmueble, i.codigo_predial, i.direccion_aprox, i.barrio, i.id_zona, h.num_personas
      FROM hogares h JOIN inmuebles i USING (id_inmueble)
      WHERE (${s.codigo_predial}::text IS NOT NULL AND i.codigo_predial = ${s.codigo_predial}::text)
         OR i.direccion_aprox ILIKE ${texto}
         OR (${s.barrio}::text IS NOT NULL AND lower(i.barrio) = lower(${s.barrio}::text))
      ORDER BY (i.codigo_predial = ${s.codigo_predial}::text) DESC NULLS LAST,
               (i.direccion_aprox ILIKE ${texto}) DESC, h.id_hogar
      LIMIT 8`;
  }

  async resolver(idSolicitud: number, d: ResolverSolicitudDto): Promise<SolicitudHogar> {
    const [s] = await this.leer({ id_solicitud: idSolicitud });
    if (!s) throw noEncontrado('Solicitud no encontrada');
    if (s.estado !== 'pendiente') throw invalido('Esta solicitud ya fue resuelta');
    if (d.accion === 'aprobar') {
      const hogar = await this.prisma.hogares.findUnique({ where: { id_hogar: d.id_hogar! }, select: { id_hogar: true } });
      if (!hogar) throw invalido('Ese hogar no existe');
      await this.prisma.$transaction([
        this.prisma.usuarios.update({ where: { id_usuario: s.id_usuario }, data: { id_hogar: d.id_hogar! } }),
        this.prisma.$executeRaw`UPDATE solicitudes_hogar SET estado = 'aprobada', id_hogar = ${d.id_hogar!}, nota = ${d.nota ?? null}, resuelto_en = now() WHERE id_solicitud = ${idSolicitud}`,
      ]);
    } else {
      await this.prisma.$executeRaw`UPDATE solicitudes_hogar SET estado = 'rechazada', nota = ${d.nota ?? null}, resuelto_en = now() WHERE id_solicitud = ${idSolicitud}`;
    }
    const [r] = await this.leer({ id_solicitud: idSolicitud });
    return aSolicitud(r);
  }
}

@ApiTags('auth')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermisosGuard)
@Permisos('mi_hogar:leer')
@Controller('yo/solicitud-hogar')
export class MiSolicitudHogarController {
  constructor(private readonly s: SolicitudesHogarService) {}

  @Get()
  mia(@UsuarioActual() u: UsuarioJwt) {
    return this.s.mia(u.sub);
  }

  @Post()
  @UseGuards(LimiteReporte)
  crear(@UsuarioActual() u: UsuarioJwt, @Body() d: NuevaSolicitudHogarDto) {
    return this.s.crear(u.sub, d);
  }
}

@ApiTags('usuarios')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermisosGuard)
@Permisos('usuarios:gestionar')
@Controller('solicitudes-hogar')
export class SolicitudesHogarController {
  constructor(private readonly s: SolicitudesHogarService) {}

  @Get()
  listar(@Query() f: FiltroSolicitudesDto) {
    return this.s.listar(f.estado);
  }

  @Get(':id/candidatos')
  candidatos(@Param('id', ParseIntPipe) id: number) {
    return this.s.candidatos(id);
  }

  @Patch(':id')
  resolver(@Param('id', ParseIntPipe) id: number, @Body() d: ResolverSolicitudDto) {
    return this.s.resolver(id, d);
  }
}
