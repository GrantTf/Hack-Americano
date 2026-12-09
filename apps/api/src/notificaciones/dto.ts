import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ArrayMaxSize, IsArray, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class RegistroDispositivoDto {
  @ApiProperty() @IsString() @MinLength(10) token_fcm: string;
  @ApiProperty({ enum: ['android', 'ios'] }) @IsIn(['android', 'ios']) plataforma: 'android' | 'ios';
  @ApiProperty({ type: [String], example: ['ZI-01'] }) @IsArray() @ArrayMaxSize(20) @IsString({ each: true }) zonas: string[];
}

export class NotificarZonaDto {
  @ApiProperty({ example: 'ZI-04' }) @IsString() id_zona: string;
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(80) titulo: string;
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(500) mensaje: string;
}

export class NotificarHogarDto {
  @ApiProperty({ example: 'HOG-00007' }) @IsString() id_hogar: string;
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(80) titulo: string;
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(500) mensaje: string;
}

export class FiltrosNotificacionesDto {
  @ApiPropertyOptional() @IsOptional() @IsString() id_zona?: string;
  @ApiPropertyOptional({ enum: ['zona', 'hogar'] }) @IsOptional() @IsIn(['zona', 'hogar']) tipo?: string;
  @ApiPropertyOptional({ enum: ['enviada', 'simulada', 'fallida', 'bloqueada_sin_consentimiento'] })
  @IsOptional() @IsIn(['enviada', 'simulada', 'fallida', 'bloqueada_sin_consentimiento']) estado?: string;
}
