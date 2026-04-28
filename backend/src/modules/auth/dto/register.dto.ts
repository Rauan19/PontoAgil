import { IsEmail, IsString, MinLength } from 'class-validator';

export class RegisterDto {
  @IsString({ message: 'O nome da barbearia deve ser um texto.' })
  nomeBarbearia: string;

  @IsString({ message: 'O nome do usuário deve ser um texto.' })
  nomeUsuario: string;

  @IsEmail({}, { message: 'Informe um e-mail válido.' })
  email: string;

  @IsString({ message: 'O telefone deve ser um texto.' })
  telefone: string;

  @IsString({ message: 'A senha deve ser um texto.' })
  @MinLength(6, { message: 'A senha deve ter no mínimo 6 caracteres.' })
  senha: string;
}
