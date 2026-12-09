import { BadRequestException, ConflictException, ForbiddenException, NotFoundException, UnauthorizedException } from '@nestjs/common';

// Formato de error del contrato: { error, codigo }.
export const noAutorizado = (error = 'Inicia sesión') => new UnauthorizedException({ error, codigo: 'NO_AUTORIZADO' });
export const prohibido = (error = 'Sin permiso') => new ForbiddenException({ error, codigo: 'NO_AUTORIZADO' });
export const noEncontrado = (error = 'No encontrado') => new NotFoundException({ error, codigo: 'NO_ENCONTRADO' });
export const invalido = (error = 'Datos inválidos') => new BadRequestException({ error, codigo: 'INVALIDO' });
export const conflicto = (error: string) => new ConflictException({ error, codigo: 'INVALIDO' });
