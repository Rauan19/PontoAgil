import { IsOptional, IsString, IsUUID, Matches } from 'class-validator';

export class HorariosDisponiveisQueryDto {
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'Informe a data no formato YYYY-MM-DD.',
  })
  data: string;

  @IsUUID('4', { message: 'Barbeiro inválido.' })
  usuarioId: string;

  @IsOptional()
  @IsUUID('4', { message: 'Serviço inválido.' })
  servicoId?: string;
}
