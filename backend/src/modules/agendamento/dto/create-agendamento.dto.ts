import {
  IsDateString,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class CreateAgendamentoDto {
  @IsUUID('all', { message: 'Cliente inválido.' })
  clienteId: string;

  @IsUUID('all', { message: 'Serviço inválido.' })
  servicoId: string;

  @IsUUID('all', { message: 'Barbeiro inválido.' })
  usuarioId: string;

  /** ISO 8601 (ex.: `2026-04-23T14:30:00.000Z` ou `2026-04-23T14:30`). */
  @IsDateString({}, { message: 'Informe uma data e hora válidas.' })
  dataHora: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000, { message: 'A observação é muito longa.' })
  observacao?: string;
}
