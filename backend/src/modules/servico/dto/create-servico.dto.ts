import { Type } from 'class-transformer';
import { IsInt, IsNumber, IsString, Min } from 'class-validator';

export class CreateServicoDto {
  @IsString({ message: 'O nome do serviço deve ser um texto.' })
  nome: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'Informe um preço válido.' })
  @Min(0, { message: 'O preço não pode ser negativo.' })
  preco: number;

  @Type(() => Number)
  @IsInt({ message: 'A duração deve ser um número inteiro de minutos.' })
  @Min(1, { message: 'A duração deve ser de pelo menos 1 minuto.' })
  duracaoMin: number;
}
