import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';
import type { Nivel, TipoAmenaza } from '@territorio/shared';

export const NIVELES: Nivel[] = ['bajo', 'medio', 'alto', 'critico'];
export const TIPOS_AMENAZA: TipoAmenaza[] = ['inundacion', 'deslizamiento', 'incendio_forestal'];

const lista = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.split(',').map((v) => v.trim()).filter(Boolean) : value;

/** Filtros de GET /inmuebles (api.md). Sergio los reutiliza en /mapa/inmuebles. */
export class FiltrosInmueblesDto {
  @ApiPropertyOptional({ example: 'ZI-04' }) @IsOptional() @IsString() zona?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() barrio?: string;
  @ApiPropertyOptional({ enum: TIPOS_AMENAZA }) @IsOptional() @IsIn(TIPOS_AMENAZA) tipo_amenaza?: TipoAmenaza;
  @ApiPropertyOptional({ description: 'Varios con coma', example: 'critico,alto' })
  @IsOptional() @Transform(lista) @IsIn(NIVELES, { each: true }) nivel?: Nivel[];
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsNumber() @Min(0) @Max(100) puntaje_min?: number;
  @ApiPropertyOptional() @IsOptional() @Transform(({ value }) => value === true || value === 'true') @IsBoolean() construccion_nueva?: boolean;
  @ApiPropertyOptional({ default: 1 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) pagina = 1;
  @ApiPropertyOptional({ default: 50, maximum: 200 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(200) por_pagina = 50;
}
