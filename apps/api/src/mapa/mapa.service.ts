import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type { Nivel, TipoAmenaza, Zona } from '@territorio/shared';
import * as fs from 'fs/promises';
import * as path from 'path';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { MapaInmueblesQueryDto } from './dto/mapa-inmuebles-query.dto.js';
import type {
  EstacionMapaProperties,
  GeoJsonFeature,
  GeoJsonFeatureCollection,
  GeoJsonGeometry,
  InmuebleMapaProperties,
  PublicoMapaProperties,
  ZonaMapaProperties,
} from './types/geojson.types.js';

const NIVELES_VALIDOS: readonly Nivel[] = ['bajo', 'medio', 'alto', 'critico'];
const MINIMO_PRIVACIDAD_LEY_1581 = 5;

interface ZonaStatsRow {
  id_zona: string;
  nombre_zona: string;
  tipo_amenaza: string;
  umbral_lluvia_mm_h: string | number | null;
  inmuebles: string | number;
  puntaje_promedio: string | number | null;
  bajo: string | number;
  medio: string | number;
  alto: string | number;
  critico: string | number;
}

interface ZonaGeomRow {
  id_zona: string;
  nombre_zona: string;
  tipo_amenaza: string;
  elemento: string;
  nivel_amenaza: string | null;
  geometry: GeoJsonGeometry;
}

interface InmuebleMapaRow {
  id_inmueble: string;
  puntaje: string | number;
  nivel: string;
  tipo_amenaza: string;
  id_zona: string;
  alerta_construccion_nueva: boolean;
  geometry: GeoJsonGeometry;
}

interface EstacionMapaRow {
  id_estacion: string;
  nombre: string | null;
  zonas_cubiertas: string[];
  lluvia_ultima_hora_mm: string | number | null;
  geometry: GeoJsonGeometry;
}

interface PublicoMapaRow {
  id_zona: string;
  nombre_zona: string;
  tipo_amenaza: string;
  nivel_amenaza: string | null;
  inmuebles: string | number;
  puntaje_promedio: string | number | null;
  bajo: string | number;
  medio: string | number;
  alto: string | number;
  critico: string | number;
  geometry: GeoJsonGeometry;
}

@Injectable()
export class MapaService {
  private readonly logger = new Logger(MapaService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * GET /zonas
   * Devuelve todas las zonas con conteo de inmuebles, puntaje promedio y distribución por nivel.
   */
  async listarZonas(): Promise<Zona[]> {
    const rows = await this.prisma.$queryRaw<ZonaStatsRow[]>(Prisma.sql`
      SELECT
        z.id_zona,
        z.nombre_zona,
        z.tipo_amenaza,
        z.umbral_lluvia_mm_h,
        COUNT(i.id_inmueble)::int AS inmuebles,
        COALESCE(ROUND(AVG(pr.puntaje)::numeric, 2), 0) AS puntaje_promedio,
        COUNT(*) FILTER (WHERE pr.nivel = 'bajo')::int AS bajo,
        COUNT(*) FILTER (WHERE pr.nivel = 'medio')::int AS medio,
        COUNT(*) FILTER (WHERE pr.nivel = 'alto')::int AS alto,
        COUNT(*) FILTER (WHERE pr.nivel = 'critico')::int AS critico
      FROM zonas_amenaza z
      LEFT JOIN inmuebles i ON i.id_zona = z.id_zona
      LEFT JOIN puntajes_riesgo pr ON pr.id_inmueble = i.id_inmueble
      GROUP BY z.id_zona, z.nombre_zona, z.tipo_amenaza, z.umbral_lluvia_mm_h
      ORDER BY z.id_zona ASC
    `);

    return rows.map((row) => this.mapZonaRow(row));
  }

  /**
   * GET /zonas/:id
   * Devuelve el resumen de una zona específica.
   */
  async obtenerZona(idZona: string): Promise<Zona> {
    const rows = await this.prisma.$queryRaw<ZonaStatsRow[]>(Prisma.sql`
      SELECT
        z.id_zona,
        z.nombre_zona,
        z.tipo_amenaza,
        z.umbral_lluvia_mm_h,
        COUNT(i.id_inmueble)::int AS inmuebles,
        COALESCE(ROUND(AVG(pr.puntaje)::numeric, 2), 0) AS puntaje_promedio,
        COUNT(*) FILTER (WHERE pr.nivel = 'bajo')::int AS bajo,
        COUNT(*) FILTER (WHERE pr.nivel = 'medio')::int AS medio,
        COUNT(*) FILTER (WHERE pr.nivel = 'alto')::int AS alto,
        COUNT(*) FILTER (WHERE pr.nivel = 'critico')::int AS critico
      FROM zonas_amenaza z
      LEFT JOIN inmuebles i ON i.id_zona = z.id_zona
      LEFT JOIN puntajes_riesgo pr ON pr.id_inmueble = i.id_inmueble
      WHERE z.id_zona = ${idZona}
      GROUP BY z.id_zona, z.nombre_zona, z.tipo_amenaza, z.umbral_lluvia_mm_h
      LIMIT 1
    `);

    if (!rows.length) {
      throw new NotFoundException({
        error: `Zona ${idZona} no encontrada`,
        codigo: 'NO_ENCONTRADO',
      });
    }

    return this.mapZonaRow(rows[0]);
  }

  /**
   * GET /mapa/zonas
   * Devuelve FeatureCollection en EPSG:4326 con polígonos de amenaza y cauces.
   * Si Neon aún no tiene geometrías cargadas (antes del merge 1), lee data/raw/zonas_amenaza.geojson
   * en modo solo lectura como respaldo.
   */
  async obtenerMapaZonas(): Promise<GeoJsonFeatureCollection<ZonaMapaProperties>> {
    try {
      const rows = await this.prisma.$queryRaw<ZonaGeomRow[]>(Prisma.sql`
        SELECT
          zg.id_zona,
          z.nombre_zona,
          z.tipo_amenaza,
          zg.elemento,
          COALESCE(zg.nivel_amenaza, z.nivel_amenaza) AS nivel_amenaza,
          ST_AsGeoJSON(zg.geom)::json AS geometry
        FROM zonas_geometrias zg
        INNER JOIN zonas_amenaza z ON z.id_zona = zg.id_zona
        ORDER BY zg.id_zona ASC, zg.elemento ASC, zg.id ASC
      `);

      if (rows.length > 0) {
        return {
          type: 'FeatureCollection',
          features: rows.map((row) => ({
            type: 'Feature',
            geometry: row.geometry,
            properties: {
              id_zona: row.id_zona,
              nombre_zona: row.nombre_zona,
              tipo_amenaza: row.tipo_amenaza as TipoAmenaza,
              elemento: row.elemento === 'cauce' ? 'cauce' : 'zona',
              nivel_amenaza: row.nivel_amenaza,
            },
          })),
        };
      }
    } catch (error) {
      this.logger.warn(
        `PostGIS no disponible para /mapa/zonas; usando respaldo data/raw/zonas_amenaza.geojson (${(error as Error).message})`,
      );
    }

    return this.leerGeoJsonZonasRespaldo();
  }

  /**
   * GET /mapa/inmuebles
   * Solo para roles con permiso 'inmuebles:leer' (funcionario, admin).
   * Soporta filtros de GET /inmuebles más bbox=minLon,minLat,maxLon,maxLat con índice espacial GIST.
   */
  async obtenerMapaInmuebles(
    query: MapaInmueblesQueryDto,
  ): Promise<GeoJsonFeatureCollection<InmuebleMapaProperties>> {
    const condiciones: Prisma.Sql[] = [Prisma.sql`TRUE`];

    if (query.zona) {
      condiciones.push(Prisma.sql`i.id_zona = ${query.zona}`);
    }

    if (query.barrio) {
      condiciones.push(Prisma.sql`LOWER(i.barrio) = LOWER(${query.barrio})`);
    }

    if (query.tipo_amenaza) {
      condiciones.push(
        Prisma.sql`COALESCE(i.tipo_amenaza, z.tipo_amenaza) = ${query.tipo_amenaza}`,
      );
    }

    if (query.nivel) {
      const niveles = query.nivel
        .split(',')
        .map((n) => n.trim().toLowerCase())
        .filter(Boolean);

      const invalidos = niveles.filter((n) => !NIVELES_VALIDOS.includes(n as Nivel));
      if (invalidos.length > 0 || niveles.length === 0) {
        throw new BadRequestException({
          error: `Nivel de riesgo inválido: ${invalidos.join(', ')}. Valores permitidos: ${NIVELES_VALIDOS.join(', ')}`,
          codigo: 'INVALIDO',
        });
      }

      condiciones.push(Prisma.sql`pr.nivel IN (${Prisma.join(niveles)})`);
    }

    if (query.puntaje_min !== undefined) {
      condiciones.push(Prisma.sql`pr.puntaje >= ${query.puntaje_min}`);
    }

    if (query.construccion_nueva !== undefined) {
      const soloNuevas = query.construccion_nueva === 'true';
      condiciones.push(Prisma.sql`pr.alerta_construccion_nueva = ${soloNuevas}`);
    }

    if (query.bbox) {
      const [minLon, minLat, maxLon, maxLat] = this.parseBbox(query.bbox);
      condiciones.push(
        Prisma.sql`ST_Intersects(i.geom, ST_MakeEnvelope(${minLon}, ${minLat}, ${maxLon}, ${maxLat}, 4326))`,
      );
    }

    const whereClause = Prisma.join(condiciones, ' AND ');

    const rows = await this.prisma.$queryRaw<InmuebleMapaRow[]>(Prisma.sql`
      SELECT
        i.id_inmueble,
        pr.puntaje,
        pr.nivel,
        COALESCE(i.tipo_amenaza, z.tipo_amenaza, 'inundacion') AS tipo_amenaza,
        i.id_zona,
        pr.alerta_construccion_nueva,
        ST_AsGeoJSON(i.geom)::json AS geometry
      FROM inmuebles i
      INNER JOIN puntajes_riesgo pr ON pr.id_inmueble = i.id_inmueble
      LEFT JOIN zonas_amenaza z ON z.id_zona = i.id_zona
      WHERE ${whereClause}
      ORDER BY pr.puntaje DESC
    `);

    const features: GeoJsonFeature<InmuebleMapaProperties>[] = rows.map((row) => ({
      type: 'Feature',
      geometry: row.geometry,
      properties: {
        id_inmueble: row.id_inmueble,
        puntaje: Number(row.puntaje),
        nivel: row.nivel as Nivel,
        tipo_amenaza: row.tipo_amenaza as TipoAmenaza,
        id_zona: row.id_zona,
        alerta_construccion_nueva: Boolean(row.alerta_construccion_nueva),
      },
    }));

    return {
      type: 'FeatureCollection',
      features,
    };
  }

  /**
   * GET /mapa/estaciones
   * Puntos de estaciones pluviométricas con lluvia de la última hora registrada.
   */
  async obtenerMapaEstaciones(): Promise<GeoJsonFeatureCollection<EstacionMapaProperties>> {
    const rows = await this.prisma.$queryRaw<EstacionMapaRow[]>(Prisma.sql`
      SELECT
        e.id_estacion,
        e.nombre,
        e.zonas_cubiertas,
        COALESCE(ultima.lluvia_ultima_hora_mm, 0) AS lluvia_ultima_hora_mm,
        ST_AsGeoJSON(e.geom)::json AS geometry
      FROM estaciones_lluvia e
      LEFT JOIN LATERAL (
        SELECT
          ROUND(SUM(ll.lluvia_mm)::numeric, 2) AS lluvia_ultima_hora_mm
        FROM lecturas_lluvia ll
        WHERE ll.id_estacion = e.id_estacion
          AND ll.fecha_hora > (
            SELECT MAX(ll2.fecha_hora) - INTERVAL '1 hour'
            FROM lecturas_lluvia ll2
            WHERE ll2.id_estacion = e.id_estacion
          )
      ) ultima ON TRUE
      ORDER BY e.id_estacion ASC
    `);

    return {
      type: 'FeatureCollection',
      features: rows.map((row) => ({
        type: 'Feature',
        geometry: row.geometry,
        properties: {
          id_estacion: row.id_estacion,
          nombre: row.nombre ?? row.id_estacion,
          zonas_cubiertas: row.zonas_cubiertas ?? [],
          lluvia_ultima_hora_mm: Number(row.lluvia_ultima_hora_mm ?? 0),
        },
      })),
    };
  }

  /**
   * GET /mapa/publico
   * Polígonos de zona con cifras agregadas (Ley 1581: sin puntos individuales de inmuebles
   * y solo zonas con al menos 5 inmuebles).
   */
  async obtenerMapaPublico(): Promise<GeoJsonFeatureCollection<PublicoMapaProperties>> {
    const rows = await this.prisma.$queryRaw<PublicoMapaRow[]>(Prisma.sql`
      WITH stats AS (
        SELECT
          i.id_zona,
          COUNT(i.id_inmueble)::int AS inmuebles,
          COALESCE(ROUND(AVG(pr.puntaje)::numeric, 2), 0) AS puntaje_promedio,
          COUNT(*) FILTER (WHERE pr.nivel = 'bajo')::int AS bajo,
          COUNT(*) FILTER (WHERE pr.nivel = 'medio')::int AS medio,
          COUNT(*) FILTER (WHERE pr.nivel = 'alto')::int AS alto,
          COUNT(*) FILTER (WHERE pr.nivel = 'critico')::int AS critico
        FROM inmuebles i
        LEFT JOIN puntajes_riesgo pr ON pr.id_inmueble = i.id_inmueble
        GROUP BY i.id_zona
        HAVING COUNT(i.id_inmueble) >= ${MINIMO_PRIVACIDAD_LEY_1581}
      )
      SELECT
        zg.id_zona,
        z.nombre_zona,
        z.tipo_amenaza,
        COALESCE(zg.nivel_amenaza, z.nivel_amenaza) AS nivel_amenaza,
        s.inmuebles,
        s.puntaje_promedio,
        s.bajo,
        s.medio,
        s.alto,
        s.critico,
        ST_AsGeoJSON(zg.geom)::json AS geometry
      FROM zonas_geometrias zg
      INNER JOIN zonas_amenaza z ON z.id_zona = zg.id_zona
      INNER JOIN stats s ON s.id_zona = zg.id_zona
      WHERE zg.elemento = 'zona'
      ORDER BY zg.id_zona ASC, zg.id ASC
    `);

    return {
      type: 'FeatureCollection',
      features: rows.map((row) => ({
        type: 'Feature',
        geometry: row.geometry,
        properties: {
          id_zona: row.id_zona,
          nombre_zona: row.nombre_zona,
          tipo_amenaza: row.tipo_amenaza as TipoAmenaza,
          nivel_amenaza: row.nivel_amenaza,
          inmuebles: Number(row.inmuebles),
          puntaje_promedio: Number(row.puntaje_promedio ?? 0),
          nivel_predominante: this.calcularNivelPredominante({
            bajo: Number(row.bajo),
            medio: Number(row.medio),
            alto: Number(row.alto),
            critico: Number(row.critico),
          }),
        },
      })),
    };
  }

  private mapZonaRow(row: ZonaStatsRow): Zona {
    return {
      id_zona: row.id_zona,
      nombre_zona: row.nombre_zona,
      tipo_amenaza: row.tipo_amenaza as TipoAmenaza,
      umbral_lluvia_mm_h:
        row.umbral_lluvia_mm_h !== null ? Number(row.umbral_lluvia_mm_h) : null,
      inmuebles: Number(row.inmuebles),
      puntaje_promedio: Number(row.puntaje_promedio ?? 0),
      por_nivel: {
        bajo: Number(row.bajo),
        medio: Number(row.medio),
        alto: Number(row.alto),
        critico: Number(row.critico),
      },
    };
  }

  private calcularNivelPredominante(porNivel: Record<Nivel, number>): Nivel {
    const prioridad: Nivel[] = ['critico', 'alto', 'medio', 'bajo'];
    let mejor: Nivel = 'bajo';
    let maxConteo = -1;

    for (const nivel of prioridad) {
      if (porNivel[nivel] > maxConteo) {
        maxConteo = porNivel[nivel];
        mejor = nivel;
      }
    }

    return mejor;
  }

  private parseBbox(bboxRaw: string): [number, number, number, number] {
    const partes = bboxRaw.split(',').map((p) => Number(p.trim()));
    if (partes.length !== 4 || partes.some((n) => !Number.isFinite(n))) {
      throw new BadRequestException({
        error: 'El parámetro bbox debe tener formato minLon,minLat,maxLon,maxLat',
        codigo: 'INVALIDO',
      });
    }

    const [minLon, minLat, maxLon, maxLat] = partes;
    if (
      minLon < -180 ||
      maxLon > 180 ||
      minLat < -90 ||
      maxLat > 90 ||
      minLon >= maxLon ||
      minLat >= maxLat
    ) {
      throw new BadRequestException({
        error: 'Coordenadas de bbox fuera de rango EPSG:4326 o invertidas',
        codigo: 'INVALIDO',
      });
    }

    return [minLon, minLat, maxLon, maxLat];
  }

  private async leerGeoJsonZonasRespaldo(): Promise<GeoJsonFeatureCollection<ZonaMapaProperties>> {
    const rutasPosibles = [
      path.resolve(process.cwd(), 'data/raw/zonas_amenaza.geojson'),
      path.resolve(process.cwd(), '../../data/raw/zonas_amenaza.geojson'),
    ];

    for (const ruta of rutasPosibles) {
      try {
        const contenido = await fs.readFile(ruta, 'utf-8');
        const parsed = JSON.parse(contenido) as GeoJsonFeatureCollection<Record<string, unknown>>;

        if (parsed?.type === 'FeatureCollection' && Array.isArray(parsed.features)) {
          return {
            type: 'FeatureCollection',
            features: parsed.features.map((f) => {
              const props = f.properties ?? {};
              const tipoGeom = f.geometry?.type;
              const esCauce =
                props.elemento === 'cauce' ||
                tipoGeom === 'LineString' ||
                tipoGeom === 'MultiLineString';

              return {
                type: 'Feature',
                geometry: f.geometry,
                properties: {
                  id_zona: String(props.id_zona ?? ''),
                  nombre_zona: String(props.nombre_zona ?? props.nombre ?? ''),
                  tipo_amenaza: String(props.tipo_amenaza ?? 'inundacion') as TipoAmenaza,
                  elemento: esCauce ? 'cauce' : 'zona',
                  nivel_amenaza: props.nivel_amenaza ? String(props.nivel_amenaza) : null,
                },
              };
            }),
          };
        }
      } catch {
        // Probar siguiente ruta candidata
      }
    }

    return { type: 'FeatureCollection', features: [] };
  }
}
