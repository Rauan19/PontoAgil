import { IsEmail, IsString } from 'class-validator';

export class AdminLoginDto {
  @IsEmail({}, { message: 'Informe um e-mail válido.' })
  email: string;

  @IsString({ message: 'A senha deve ser um texto.' })
  senha: string;
}
