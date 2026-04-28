import { IsEnum, IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min } from 'class-validator';
import { StatusAgendamento } from '../../../common/enums/status-agendamento.enum';

export class ListAgendamentosQueryDto {
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'Use o formato de data YYYY-MM-DD.',
  })
  data?: string;

  @IsOptional()
  @IsUUID('4')
  usuarioId?: string;

  @IsOptional()
  @IsEnum(StatusAgendamento, { message: 'Status inválido.' })
  status?: StatusAgendamento;

  /** Início do intervalo (YYYY-MM-DD), inclusive — use com `dataFim` (sem enviar `data`). */
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'dataInicio: use YYYY-MM-DD.',
  })
  dataInicio?: string;

  /** Fim do intervalo (YYYY-MM-DD), inclusive — use com `dataInicio`. */
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'dataFim: use YYYY-MM-DD.',
  })
  dataFim?: string;

  /** Ordenação por `data_hora` (padrão `asc` para compatibilidade com a agenda). */
  @IsOptional()
  @IsIn(['asc', 'desc'], { message: 'ordem deve ser asc ou desc.' })
  ordem?: 'asc' | 'desc';

  @IsOptional()
  @IsInt({ message: 'pagina deve ser um inteiro.' })
  @Min(1, { message: 'pagina deve ser >= 1.' })
  pagina?: number;

  @IsOptional()
  @IsInt({ message: 'limite deve ser um inteiro.' })
  @Min(1, { message: 'limite deve ser >= 1.' })
  @Max(100, { message: 'limite máximo é 100.' })
  limite?: number;

  @IsOptional()
  @IsString()
  @MaxLength(120, { message: 'busca muito longa.' })
  busca?: string;
}
