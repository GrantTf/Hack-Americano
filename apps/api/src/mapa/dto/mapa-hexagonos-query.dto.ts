import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';

export class MapaHexagonosQueryDto {
  @ApiPropertyOptional({
    description:
      'Resolución H3: 8 (pública, ~0.74 km²) o 9 (solo funcionario/admin, ~0.10 km²)',
    enum: [8, 9],
    default: 8,
  })
  @IsOptional()
  @Transform(({ value }) => (value !== undefined && value !== '' ? Number(value) : 8))
  @IsInt()
  @IsIn([8, 9])
  res?: 8 | 9;
}

export class MapaHexagonoVecinosQueryDto {
  @ApiPropertyOptional({
    description: 'Radio de anillos k alrededor de la celda H3 (1 a 3)',
    minimum: 1,
    maximum: 3,
    default: 1,
  })
  @IsOptional()
  @Transform(({ value }) => (value !== undefined && value !== '' ? Number(value) : 1))
  @IsInt()
  @Min(1)
  @Max(3)
  k?: number;
}
