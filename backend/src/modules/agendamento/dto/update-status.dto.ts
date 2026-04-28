import { IsIn, IsOptional, IsString, MaxLength, ValidateIf } from 'class-validator';
import { StatusAgendamento } from '../../../common/enums/status-agendamento.enum';

const permitidos = [
  StatusAgendamento.CONFIRMADO,
  StatusAgendamento.CANCELADO,
  StatusAgendamento.CONCLUIDO,
] as const;

export class UpdateStatusDto {
  @IsIn(permitidos, {
    message: 'Status inválido. Use CONFIRMADO, CANCELADO ou CONCLUIDO.',
  })
  status: StatusAgendamento;

  @ValidateIf((o: UpdateStatusDto) => o.status === StatusAgendamento.CANCELADO)
  @IsOptional()
  @IsString({ message: 'O motivo deve ser texto.' })
  @MaxLength(2000, { message: 'O motivo pode ter no máximo 2000 caracteres.' })
  motivoCancelamento?: string | null;
}
