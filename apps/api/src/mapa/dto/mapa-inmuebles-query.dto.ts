import { ApiPropertyOptional } from '@nestjs/swagger';
import type { TipoAmenaza } from '@territorio/shared';
import { Transform } from 'class-transformer';
import { IsBooleanString, IsIn, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';

const TIPOS_AMENAZA: TipoAmenaza[] = ['inundacion', 'deslizamiento', 'incendio_forestal'];

export class MapaInmueblesQueryDto {
  @ApiPropertyOptional({ description: 'Filtrar por identificador de zona (ej. ZI-04)' })
  @IsOptional()
  @IsString()
  zona?: string;

  @ApiPropertyOptional({ description: 'Filtrar por nombre de barrio' })
  @IsOptional()
  @IsString()
  barrio?: string;

  @ApiPropertyOptional({
    description: 'Filtrar por tipo de amenaza',
    enum: TIPOS_AMENAZA,
  })
  @IsOptional()
  @IsIn(TIPOS_AMENAZA)
  tipo_amenaza?: TipoAmenaza;

  @ApiPropertyOptional({
    description: 'Uno o varios niveles separados por coma (bajo,medio,alto,critico)',
    example: 'critico,alto',
  })
  @IsOptional()
  @IsString()
  nivel?: string;

  @ApiPropertyOptional({
    description: 'Puntaje mínimo de riesgo (0 a 100)',
    minimum: 0,
    maximum: 100,
  })
  @IsOptional()
  @Transform(({ value }) => (value !== undefined && value !== '' ? Number(value) : undefined))
  @IsNumber()
  @Min(0)
  @Max(100)
  puntaje_min?: number;

  @ApiPropertyOptional({
    description: 'Solo inmuebles marcados como construcción nueva en zona de amenaza',
    example: 'true',
  })
  @IsOptional()
  @IsBooleanString()
  construccion_nueva?: string;

  @ApiPropertyOptional({
    description: 'Caja delimitadora en EPSG:4326: minLon,minLat,maxLon,maxLat',
    example: '-74.20,4.55,-74.05,4.75',
  })
  @IsOptional()
  @IsString()
  bbox?: string;
}
