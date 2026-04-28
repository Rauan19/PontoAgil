import { IsEmail, IsString } from 'class-validator';

export class CreateClienteDto {
  @IsString({ message: 'O nome deve ser um texto.' })
  nome: string;

  @IsString({ message: 'O telefone deve ser um texto.' })
  telefone: string;

  @IsEmail({}, { message: 'Informe um e-mail válido.' })
  email: string;
}
