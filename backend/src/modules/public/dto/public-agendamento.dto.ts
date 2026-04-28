import { Type } from 'class-transformer';
import {
  IsDate,
  IsEmail,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';

/** Cadastro público: nome/telefone/e-mail/senha só são obrigatórios sem JWT de cliente (validado no serviço). */
export class PublicAgendamentoDto {
  @IsOptional()
  @IsString({ message: 'O nome deve ser um texto.' })
  nome?: string;

  @IsOptional()
  @IsString({ message: 'O telefone deve ser um texto.' })
  telefone?: string;

  @IsOptional()
  @IsEmail({}, { message: 'Informe um e-mail válido.' })
  email?: string;

  @IsOptional()
  @IsString({ message: 'A senha deve ser um texto.' })
  @MinLength(6, { message: 'A senha deve ter no mínimo 6 caracteres.' })
  senha?: string;

  @IsOptional()
  @IsString({ message: 'A confirmação de senha deve ser um texto.' })
  @MinLength(6, { message: 'A confirmação de senha deve ter no mínimo 6 caracteres.' })
  senhaConfirmacao?: string;

  @IsUUID('4', { message: 'Serviço inválido.' })
  servicoId: string;

  @IsUUID('4', { message: 'Barbeiro inválido.' })
  usuarioId: string;

  @Type(() => Date)
  @IsDate({ message: 'Informe uma data e hora válidas.' })
  dataHora: Date;

  @IsOptional()
  @IsString()
  @MaxLength(2000, { message: 'A observação é muito longa.' })
  observacao?: string;
}
