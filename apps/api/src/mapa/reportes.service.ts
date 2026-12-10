import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Nivel, TipoAmenaza } from '@territorio/shared';
import type { UsuarioJwt } from '../auth/index.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  type CrearReporteDto,
  type EstadoReporte,
  type ListarReportesQueryDto,
} from './dto/reportes.dto.js';
import { QvacService, type ResumenAdminQvac } from './qvac.service.js';
import type { GeoJsonFeatureCollection, GeoJsonGeometry } from './types/geojson.types.js';

export interface ReporteCiudadano {
  id_reporte: number;
  tipo_evento: TipoAmenaza;
  descripcion: string;
  lat: number;
  lon: number;
  precision_gps_m: number | null;
  id_zona: string | null;
  nombre_zona: string | null;
  celda_h3: string | null;
  foto_data_url: string | null;
  foto_capturada_en: string | null;
  reportado_por: string;
  estado: EstadoReporte;
  severidad_ia: Nivel | null;
  analisis_ia: string | null;
  creado_en: string;
}

export interface ListaReportesRespuesta {
  reportes: ReporteCiudadano[];
  resumen: {
    total: number;
    pendientes: number;
    en_revision: number;
    verificados: number;
    criticos_altos: number;
  };
}

interface ReporteRow {
  id_reporte: number;
  tipo_evento: string;
  descripcion: string;
  lat: number;
  lon: number;
  precision_gps_m: number | null;
  id_zona: string | null;
  nombre_zona: string | null;
  celda_h3: string | null;
  foto_data_url: string | null;
  foto_capturada_en: Date | string | null;
  reportado_por: string | null;
  estado: string;
  severidad_ia: string | null;
  analisis_ia: string | null;
  creado_en: Date | string;
}

interface ContextoEspacialRow {
  id_zona: string | null;
  nombre_zona: string | null;
  nivel_amenaza: string | null;
  celda_h3: string | null;
  inmuebles_cercanos: number;
}

@Injectable()
export class ReportesService {
  private tablaLista = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly qvac: QvacService,
  ) {}

  private async asegurarTabla(): Promise<void> {
    if (this.tablaLista) return;
    await this.prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS reportes_ciudadanos (
        id_reporte        serial PRIMARY KEY,
        tipo_evento       text NOT NULL CHECK (tipo_evento IN ('deslizamiento','inundacion','incendio_forestal')),
        descripcion       text NOT NULL,
        lat               double precision NOT NULL,
        lon               double precision NOT NULL,
        precision_gps_m   double precision,
        geom              geometry(Point, 4326) NOT NULL,
        id_zona           text REFERENCES zonas_amenaza(id_zona),
        celda_h3          text,
        foto_data_url     text,
        foto_capturada_en timestamptz,
        id_usuario        int REFERENCES usuarios(id_usuario),
        reportado_por     text,
        estado            text NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente','en_revision','verificado','descartado')),
        severidad_ia      text CHECK (severidad_ia IN ('bajo','medio','alto','critico')),
        analisis_ia       text,
        creado_en         timestamptz NOT NULL DEFAULT now()
      )
    `);
    // Una sentencia por llamada: con parámetros preparados Postgres no acepta varias juntas.
    await this.prisma.$executeRawUnsafe(
      'CREATE INDEX IF NOT EXISTS idx_reportes_ciudadanos_geom ON reportes_ciudadanos USING gist (geom)',
    );
    await this.prisma.$executeRawUnsafe(
      'CREATE INDEX IF NOT EXISTS idx_reportes_ciudadanos_estado ON reportes_ciudadanos (estado, creado_en DESC)',
    );
    this.tablaLista = true;
  }

  async crearReporte(dto: CrearReporteDto, usuario?: UsuarioJwt): Promise<ReporteCiudadano> {
    await this.asegurarTabla();

    if (dto.foto_data_url && !dto.foto_data_url.startsWith('data:image/')) {
      throw new BadRequestException({
        error: 'La foto debe ser una imagen válida (data:image/...)',
        codigo: 'INVALIDO',
      });
    }

    const ctxEspacial = await this.obtenerContextoEspacial(dto.lat, dto.lon);

    const triage = await this.qvac.analizarReporte({
      tipo_evento: dto.tipo_evento,
      descripcion: dto.descripcion,
      lat: dto.lat,
      lon: dto.lon,
      id_zona: ctxEspacial.id_zona,
      nombre_zona: ctxEspacial.nombre_zona,
      nivel_amenaza_zona: ctxEspacial.nivel_amenaza,
      celda_h3: ctxEspacial.celda_h3,
      inmuebles_cercanos: ctxEspacial.inmuebles_cercanos,
      tiene_foto: Boolean(dto.foto_data_url),
    });

    const idUsuario = usuario?.sub ?? null;
    const reportadoPor = dto.reportado_por?.trim() || (usuario ? `Usuario #${usuario.sub}` : 'Ciudadano');
    const fotoFecha = dto.foto_capturada_en ? new Date(dto.foto_capturada_en) : new Date();

    const rows = await this.prisma.$queryRaw<ReporteRow[]>(Prisma.sql`
      INSERT INTO reportes_ciudadanos (
        tipo_evento, descripcion, lat, lon, precision_gps_m, geom,
        id_zona, celda_h3, foto_data_url, foto_capturada_en,
        id_usuario, reportado_por, severidad_ia, analisis_ia
      ) VALUES (
        ${dto.tipo_evento},
        ${dto.descripcion.trim()},
        ${dto.lat},
        ${dto.lon},
        ${dto.precision_gps_m ?? null},
        ST_SetSRID(ST_MakePoint(${dto.lon}, ${dto.lat}), 4326),
        ${ctxEspacial.id_zona},
        ${ctxEspacial.celda_h3},
        ${dto.foto_data_url ?? null},
        ${fotoFecha},
        ${idUsuario},
        ${reportadoPor},
        ${triage.severidad},
        ${triage.analisis}
      )
      RETURNING
        id_reporte, tipo_evento, descripcion, lat, lon, precision_gps_m,
        id_zona, NULL::text AS nombre_zona, celda_h3, foto_data_url, foto_capturada_en,
        reportado_por, estado, severidad_ia, analisis_ia, creado_en
    `);

    const creado = this.mapRow(rows[0]);
    creado.nombre_zona = ctxEspacial.nombre_zona;
    return creado;
  }

  async listarReportes(query: ListarReportesQueryDto): Promise<ListaReportesRespuesta> {
    await this.asegurarTabla();

    const condiciones: Prisma.Sql[] = [Prisma.sql`TRUE`];
    if (query.estado) {
      condiciones.push(Prisma.sql`r.estado = ${query.estado}`);
    }
    if (query.tipo_evento) {
      condiciones.push(Prisma.sql`r.tipo_evento = ${query.tipo_evento}`);
    }
    const whereClause = Prisma.join(condiciones, ' AND ');

    const rows = await this.prisma.$queryRaw<ReporteRow[]>(Prisma.sql`
      SELECT
        r.id_reporte,
        r.tipo_evento,
        r.descripcion,
        r.lat,
        r.lon,
        r.precision_gps_m,
        r.id_zona,
        z.nombre_zona,
        r.celda_h3,
        r.foto_data_url,
        r.foto_capturada_en,
        r.reportado_por,
        r.estado,
        r.severidad_ia,
        r.analisis_ia,
        r.creado_en
      FROM reportes_ciudadanos r
      LEFT JOIN zonas_amenaza z ON z.id_zona = r.id_zona
      WHERE ${whereClause}
      ORDER BY r.creado_en DESC
      LIMIT 200
    `);

    const reportes = rows.map((row) => this.mapRow(row));
    return {
      reportes,
      resumen: {
        total: reportes.length,
        pendientes: reportes.filter((r) => r.estado === 'pendiente').length,
        en_revision: reportes.filter((r) => r.estado === 'en_revision').length,
        verificados: reportes.filter((r) => r.estado === 'verificado').length,
        criticos_altos: reportes.filter(
          (r) => r.severidad_ia === 'critico' || r.severidad_ia === 'alto',
        ).length,
      },
    };
  }

  async obtenerGeoJsonReportes(): Promise<GeoJsonFeatureCollection<Record<string, unknown>>> {
    await this.asegurarTabla();

    const rows = await this.prisma.$queryRaw<
      (Omit<ReporteRow, 'foto_data_url'> & { geometry: GeoJsonGeometry })[]
    >(Prisma.sql`
      SELECT
        r.id_reporte,
        r.tipo_evento,
        r.descripcion,
        r.lat,
        r.lon,
        r.precision_gps_m,
        r.id_zona,
        z.nombre_zona,
        r.celda_h3,
        r.foto_capturada_en,
        r.reportado_por,
        r.estado,
        r.severidad_ia,
        r.analisis_ia,
        r.creado_en,
        ST_AsGeoJSON(r.geom)::json AS geometry
      FROM reportes_ciudadanos r
      LEFT JOIN zonas_amenaza z ON z.id_zona = r.id_zona
      ORDER BY r.creado_en DESC
      LIMIT 200
    `);

    return {
      type: 'FeatureCollection',
      features: rows.map((r) => ({
        type: 'Feature',
        geometry: r.geometry,
        properties: {
          id_reporte: r.id_reporte,
          tipo_evento: r.tipo_evento,
          descripcion: r.descripcion,
          id_zona: r.id_zona,
          nombre_zona: r.nombre_zona,
          celda_h3: r.celda_h3,
          estado: r.estado,
          severidad_ia: r.severidad_ia,
          creado_en: new Date(r.creado_en).toISOString(),
        },
      })),
    };
  }

  async actualizarEstado(idReporte: number, estado: EstadoReporte): Promise<ReporteCiudadano> {
    await this.asegurarTabla();

    const rows = await this.prisma.$queryRaw<ReporteRow[]>(Prisma.sql`
      UPDATE reportes_ciudadanos r
      SET estado = ${estado}
      FROM zonas_amenaza z
      WHERE r.id_reporte = ${idReporte}
        AND (r.id_zona = z.id_zona OR r.id_zona IS NULL)
      RETURNING
        r.id_reporte, r.tipo_evento, r.descripcion, r.lat, r.lon, r.precision_gps_m,
        r.id_zona, CASE WHEN r.id_zona IS NULL THEN NULL ELSE z.nombre_zona END AS nombre_zona,
        r.celda_h3, r.foto_data_url, r.foto_capturada_en,
        r.reportado_por, r.estado, r.severidad_ia, r.analisis_ia, r.creado_en
    `);

    if (!rows.length) {
      // Intento directo si zonas_amenaza estaba vacía
      const direct = await this.prisma.$queryRaw<ReporteRow[]>(Prisma.sql`
        UPDATE reportes_ciudadanos
        SET estado = ${estado}
        WHERE id_reporte = ${idReporte}
        RETURNING
          id_reporte, tipo_evento, descripcion, lat, lon, precision_gps_m,
          id_zona, NULL::text AS nombre_zona, celda_h3, foto_data_url, foto_capturada_en,
          reportado_por, estado, severidad_ia, analisis_ia, creado_en
      `);
      if (!direct.length) {
        throw new NotFoundException({
          error: `Reporte #${idReporte} no encontrado`,
          codigo: 'NO_ENCONTRADO',
        });
      }
      return this.mapRow(direct[0]);
    }

    return this.mapRow(rows[0]);
  }

  async reanalizarConQvac(idReporte: number): Promise<ReporteCiudadano> {
    await this.asegurarTabla();

    const existentes = await this.prisma.$queryRaw<ReporteRow[]>(Prisma.sql`
      SELECT
        r.id_reporte, r.tipo_evento, r.descripcion, r.lat, r.lon, r.precision_gps_m,
        r.id_zona, z.nombre_zona, r.celda_h3, r.foto_data_url, r.foto_capturada_en,
        r.reportado_por, r.estado, r.severidad_ia, r.analisis_ia, r.creado_en
      FROM reportes_ciudadanos r
      LEFT JOIN zonas_amenaza z ON z.id_zona = r.id_zona
      WHERE r.id_reporte = ${idReporte}
      LIMIT 1
    `);

    if (!existentes.length) {
      throw new NotFoundException({
        error: `Reporte #${idReporte} no encontrado`,
        codigo: 'NO_ENCONTRADO',
      });
    }

    const r = existentes[0];
    const ctxEspacial = await this.obtenerContextoEspacial(Number(r.lat), Number(r.lon));
    const triage = await this.qvac.analizarReporte({
      tipo_evento: r.tipo_evento as TipoAmenaza,
      descripcion: r.descripcion,
      lat: Number(r.lat),
      lon: Number(r.lon),
      id_zona: r.id_zona,
      nombre_zona: r.nombre_zona,
      nivel_amenaza_zona: ctxEspacial.nivel_amenaza,
      celda_h3: r.celda_h3 ?? ctxEspacial.celda_h3,
      inmuebles_cercanos: ctxEspacial.inmuebles_cercanos,
      tiene_foto: Boolean(r.foto_data_url),
    });

    const updated = await this.prisma.$queryRaw<ReporteRow[]>(Prisma.sql`
      UPDATE reportes_ciudadanos
      SET severidad_ia = ${triage.severidad}, analisis_ia = ${triage.analisis}
      WHERE id_reporte = ${idReporte}
      RETURNING
        id_reporte, tipo_evento, descripcion, lat, lon, precision_gps_m,
        id_zona, NULL::text AS nombre_zona, celda_h3, foto_data_url, foto_capturada_en,
        reportado_por, estado, severidad_ia, analisis_ia, creado_en
    `);

    const mapped = this.mapRow(updated[0]);
    mapped.nombre_zona = r.nombre_zona;
    return mapped;
  }

  async analizarResumenConQvac(): Promise<ResumenAdminQvac> {
    const { reportes } = await this.listarReportes({});
    return this.qvac.analizarResumenAdmin(reportes);
  }

  private async obtenerContextoEspacial(lat: number, lon: number): Promise<ContextoEspacialRow> {
    try {
      const rows = await this.prisma.$queryRaw<ContextoEspacialRow[]>(Prisma.sql`
        WITH punto AS (
          SELECT ST_SetSRID(ST_MakePoint(${lon}, ${lat}), 4326) AS g
        ),
        zona_match AS (
          SELECT
            z.id_zona,
            z.nombre_zona,
            COALESCE(zg.nivel_amenaza, z.nivel_amenaza) AS nivel_amenaza
          FROM zonas_geometrias zg
          INNER JOIN zonas_amenaza z ON z.id_zona = zg.id_zona
          CROSS JOIN punto p
          WHERE zg.elemento = 'zona'
            AND ST_DWithin(zg.geom::geography, p.g::geography, 500)
          ORDER BY ST_Covers(zg.geom, p.g) DESC, ST_Distance(zg.geom::geography, p.g::geography) ASC
          LIMIT 1
        ),
        h3_info AS (
          SELECT h3_lat_lng_to_cell(p.g, 8) AS celda FROM punto p
        )
        SELECT
          (SELECT id_zona FROM zona_match) AS id_zona,
          (SELECT nombre_zona FROM zona_match) AS nombre_zona,
          (SELECT nivel_amenaza FROM zona_match) AS nivel_amenaza,
          (SELECT celda::text FROM h3_info) AS celda_h3,
          COALESCE(
            (SELECT COUNT(*)::int FROM inmuebles i WHERE h3_lat_lng_to_cell(i.geom, 8) = (SELECT celda FROM h3_info)),
            0
          ) AS inmuebles_cercanos
      `);

      if (rows.length > 0) {
        return {
          id_zona: rows[0].id_zona ?? null,
          nombre_zona: rows[0].nombre_zona ?? null,
          nivel_amenaza: rows[0].nivel_amenaza ?? null,
          celda_h3: rows[0].celda_h3 ?? null,
          inmuebles_cercanos: Number(rows[0].inmuebles_cercanos ?? 0),
        };
      }
    } catch {
      // Si PostGIS/H3 no están disponibles en entorno de pruebas, continuar sin bloquear el reporte
    }

    return {
      id_zona: null,
      nombre_zona: null,
      nivel_amenaza: null,
      celda_h3: null,
      inmuebles_cercanos: 0,
    };
  }

  private mapRow(row: ReporteRow): ReporteCiudadano {
    return {
      id_reporte: Number(row.id_reporte),
      tipo_evento: row.tipo_evento as TipoAmenaza,
      descripcion: row.descripcion,
      lat: Number(row.lat),
      lon: Number(row.lon),
      precision_gps_m: row.precision_gps_m !== null ? Number(row.precision_gps_m) : null,
      id_zona: row.id_zona ?? null,
      nombre_zona: row.nombre_zona ?? null,
      celda_h3: row.celda_h3 ?? null,
      foto_data_url: row.foto_data_url ?? null,
      foto_capturada_en: row.foto_capturada_en ? new Date(row.foto_capturada_en).toISOString() : null,
      reportado_por: row.reportado_por ?? 'Ciudadano',
      estado: row.estado as EstadoReporte,
      severidad_ia: (row.severidad_ia as Nivel) ?? null,
      analisis_ia: row.analisis_ia ?? null,
      creado_en: new Date(row.creado_en).toISOString(),
    };
  }
}
