import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsInt, IsNumber, IsOptional, IsString, Max, Min, MinLength } from 'class-validator';
import type { Accion } from '@territorio/shared';

export const ACCIONES: Accion[] = ['mitigar', 'reubicar', 'vigilar', 'comunicar'];

/** Una acción de PUT /planes/:id_zona. id_plan se ignora: el PUT reemplaza todas las acciones. */
export class AccionPlanDto {
  @ApiPropertyOptional() @IsOptional() @IsInt() id_plan?: number;
  @ApiProperty({ enum: ACCIONES }) @IsIn(ACCIONES) accion: Accion;
  @ApiProperty() @IsString() @MinLength(1) descripcion: string;
  @ApiProperty() @IsInt() @Min(1) orden_prioridad: number;
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsString() intervencion?: string | null;
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsNumber() @Min(0) cantidad?: number | null;
  @ApiPropertyOptional({ nullable: true, description: 'Si falta, se calcula con costos_referencia × cantidad' })
  @IsOptional() @IsNumber() @Min(0) costo_estimado_cop?: number | null;
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsInt() @Min(0) inmuebles_objetivo?: number | null;
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsNumber() @Min(0) @Max(100) meta_reduccion_pct?: number | null;
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsString() indicador?: string | null;
}
