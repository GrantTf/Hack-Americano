import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsEmail, IsIn, IsInt, IsOptional, IsString, Max, Min, MinLength, ValidateIf } from 'class-validator';

export class FiltrosUsuariosDto {
  @ApiPropertyOptional({ enum: ['ciudadano', 'funcionario', 'admin'] }) @IsOptional() @IsIn(['ciudadano', 'funcionario', 'admin']) rol?: string;
  @ApiPropertyOptional({ default: 1 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) pagina = 1;
  @ApiPropertyOptional({ default: 50 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(200) por_pagina = 50;
}

/** Solo funcionario o admin: los ciudadanos se registran solos. */
export class CrearUsuarioDto {
  @ApiProperty() @IsEmail() email: string;
  @ApiProperty({ minLength: 8 }) @IsString() @MinLength(8) password: string;
  @ApiProperty() @IsString() @MinLength(1) nombre: string;
  @ApiProperty({ enum: ['funcionario', 'admin'] }) @IsIn(['funcionario', 'admin']) rol: 'funcionario' | 'admin';
}

export class CambioUsuarioDto {
  @ApiPropertyOptional({ enum: ['ciudadano', 'funcionario', 'admin'] }) @IsOptional() @IsIn(['ciudadano', 'funcionario', 'admin']) rol?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() activo?: boolean;
  @ApiPropertyOptional({ nullable: true, description: 'Vincula un ciudadano con su hogar. null desvincula.' })
  @IsOptional() @ValidateIf((_, v) => v !== null) @IsString() id_hogar?: string | null;
}
