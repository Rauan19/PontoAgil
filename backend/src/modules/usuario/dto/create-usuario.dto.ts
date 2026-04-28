import { IsEmail, IsIn, IsString, MinLength } from 'class-validator';
import { Role } from '../../../common/enums/role.enum';

export class CreateUsuarioDto {
  @IsString({ message: 'O nome deve ser um texto.' })
  nome: string;

  @IsEmail({}, { message: 'Informe um e-mail válido.' })
  email: string;

  @IsString({ message: 'O telefone deve ser um texto.' })
  telefone: string;

  @IsString({ message: 'A senha deve ser um texto.' })
  @MinLength(6, { message: 'A senha deve ter no mínimo 6 caracteres.' })
  senha: string;

  @IsIn([Role.BARBEIRO], { message: 'Papel inválido. Use BARBEIRO.' })
  role: Role;
}
