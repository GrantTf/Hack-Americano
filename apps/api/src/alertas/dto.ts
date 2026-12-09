import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsString, Max, Min } from 'class-validator';

export class SimularLluviaDto {
  @ApiProperty({ example: 'ZI-04' }) @IsString() id_zona: string;
  @ApiProperty({ example: 40, description: 'mm en la última hora' }) @IsNumber() @Min(0) @Max(500) lluvia_mm: number;
}
