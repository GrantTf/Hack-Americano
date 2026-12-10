import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ArrayMinSize, IsArray, IsBoolean, IsEmail, IsIn, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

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
  @ApiPropertyOptional({ description: 'Permiso de POST /auth/codigo/verificar. Obligatorio cuando el servidor tiene correo configurado.' })
  @IsOptional() @IsString() token_verificacion?: string;
}

export class PedirCodigoDto {
  @ApiProperty() @IsEmail() email: string;
  @ApiProperty({ enum: ['registro', 'recuperar'] }) @IsIn(['registro', 'recuperar']) proposito: 'registro' | 'recuperar';
}

export class VerificarCodigoDto extends PedirCodigoDto {
  @ApiProperty({ example: '123456' }) @Matches(/^\d{6}$/, { message: 'El código tiene 6 números' }) codigo: string;
}

export class RestablecerDto {
  @ApiProperty() @IsString() token_verificacion: string;
  @ApiProperty({ minLength: 8 }) @IsString() @MinLength(8) password: string;
}

export class CambioPerfilDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MinLength(1) @MaxLength(120) nombre?: string;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() @ArrayMinSize(1, { message: 'Elige al menos una zona' }) @IsString({ each: true }) zonas?: string[];
  @ApiPropertyOptional() @IsOptional() @IsBoolean() acepta_notificaciones?: boolean;
}
