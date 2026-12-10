import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { TipoAmenaza } from '@territorio/shared';
import { Transform } from 'class-transformer';
import {
  IsIn,
  IsISO8601,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export const TIPOS_EVENTO_REPORTE: TipoAmenaza[] = [
  'deslizamiento',
  'inundacion',
  'incendio_forestal',
];

export type EstadoReporte = 'pendiente' | 'en_revision' | 'verificado' | 'descartado';

export const ESTADOS_REPORTE: EstadoReporte[] = [
  'pendiente',
  'en_revision',
  'verificado',
  'descartado',
];

export class CrearReporteDto {
  @ApiProperty({
    description: 'Tipo de accidente o evento reportado',
    enum: TIPOS_EVENTO_REPORTE,
    example: 'inundacion',
  })
  @IsIn(TIPOS_EVENTO_REPORTE)
  tipo_evento: TipoAmenaza;

  @ApiProperty({
    description: 'Descripción breve de lo observado en el sitio',
    example: 'Arroyo desbordado bloqueando la vía principal, agua entrando a dos casas.',
  })
  @IsString()
  @MinLength(5)
  @MaxLength(1000)
  descripcion: string;

  @ApiProperty({ description: 'Latitud GPS donde se tomó la foto (EPSG:4326)', example: 10.9878 })
  @Transform(({ value }) => Number(value))
  @IsNumber()
  @Min(-90)
  @Max(90)
  lat: number;

  @ApiProperty({ description: 'Longitud GPS donde se tomó la foto (EPSG:4326)', example: -74.7889 })
  @Transform(({ value }) => Number(value))
  @IsNumber()
  @Min(-180)
  @Max(180)
  lon: number;

  @ApiPropertyOptional({ description: 'Precisión estimada del GPS en metros', example: 12.5 })
  @IsOptional()
  @Transform(({ value }) => (value !== undefined && value !== null ? Number(value) : undefined))
  @IsNumber()
  @Min(0)
  @Max(50000)
  precision_gps_m?: number;

  @ApiPropertyOptional({
    description: 'Foto comprimida en formato Data URL (image/jpeg o image/webp, máx. ~85 KB)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(120000)
  foto_data_url?: string;

  @ApiPropertyOptional({ description: 'Fecha/hora ISO 8601 de captura de la foto' })
  @IsOptional()
  @IsISO8601()
  foto_capturada_en?: string;

  @ApiPropertyOptional({ description: 'Nombre opcional de quien reporta (si es anónimo)' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  reportado_por?: string;
}

export class ActualizarEstadoReporteDto {
  @ApiProperty({ enum: ESTADOS_REPORTE, example: 'verificado' })
  @IsIn(ESTADOS_REPORTE)
  estado: EstadoReporte;
}

export class ListarReportesQueryDto {
  @ApiPropertyOptional({ enum: ESTADOS_REPORTE })
  @IsOptional()
  @IsIn(ESTADOS_REPORTE)
  estado?: EstadoReporte;

  @ApiPropertyOptional({ enum: TIPOS_EVENTO_REPORTE })
  @IsOptional()
  @IsIn(TIPOS_EVENTO_REPORTE)
  tipo_evento?: TipoAmenaza;
}
