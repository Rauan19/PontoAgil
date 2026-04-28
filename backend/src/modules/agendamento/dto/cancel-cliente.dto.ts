import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CancelClienteDto {
  @IsOptional()
  @IsString({ message: 'O motivo deve ser um texto.' })
  @MaxLength(2000, { message: 'O motivo pode ter no máximo 2000 caracteres.' })
  motivoCancelamento?: string | null;
}
