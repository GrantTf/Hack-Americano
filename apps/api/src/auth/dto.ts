import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ArrayMinSize, IsArray, IsBoolean, IsEmail, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'riesgo@territorio.demo' }) @IsEmail() email: string;
  @ApiProperty() @IsString() @MinLength(1) password: string;
}

export class RegistroDto {
  @ApiProperty() @IsEmail() email: string;
  @ApiProperty({ minLength: 8 }) @IsString() @MinLength(8) password: string;
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(120) nombre: string;
  @ApiProperty({ type: [String], example: ['ZI-01'] }) @IsArray() @ArrayMinSize(1, { message: 'Elige al menos una zona' }) @IsString({ each: true }) zonas: string[];
  @ApiProperty() @IsBoolean() acepta_notificaciones: boolean;
}

export class CambioPerfilDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MinLength(1) @MaxLength(120) nombre?: string;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() @ArrayMinSize(1, { message: 'Elige al menos una zona' }) @IsString({ each: true }) zonas?: string[];
  @ApiPropertyOptional() @IsOptional() @IsBoolean() acepta_notificaciones?: boolean;
}
