import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsNumber, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

export class SimularLluviaDto {
  @ApiProperty({ example: 'ZI-04' }) @IsString() id_zona: string;
  @ApiProperty({ example: 40, description: 'mm en la última hora' }) @IsNumber() @Min(0) @Max(500) lluvia_mm: number;
}

export class EnviarPropuestaDto {
  @ApiPropertyOptional({ description: 'Título corregido por la persona' }) @IsOptional() @IsString() @MinLength(3) @MaxLength(120) titulo?: string;
  @ApiPropertyOptional({ description: 'Mensaje corregido por la persona' }) @IsOptional() @IsString() @MinLength(5) @MaxLength(500) mensaje?: string;
}

export class ListarPropuestasDto {
  @ApiPropertyOptional({ enum: ['pendiente', 'enviada', 'descartada', 'todas'], default: 'pendiente' })
  @IsOptional() @IsIn(['pendiente', 'enviada', 'descartada', 'todas'])
  estado?: 'pendiente' | 'enviada' | 'descartada' | 'todas';
}
