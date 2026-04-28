import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsInt,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class DisponibilidadeItemDto {
  @IsInt()
  @Min(0)
  @Max(6)
  diaSemana: number;

  @IsInt()
  @Min(0)
  @Max(24 * 60 - 1)
  inicioMin: number;

  @IsInt()
  @Min(1)
  @Max(24 * 60)
  fimMin: number;

  @IsBoolean()
  ativo: boolean;
}

export class SaveDisponibilidadeDto {
  @IsArray()
  @ArrayMinSize(0)
  @ArrayMaxSize(64)
  @ValidateNested({ each: true })
  @Type(() => DisponibilidadeItemDto)
  items: DisponibilidadeItemDto[];
}

