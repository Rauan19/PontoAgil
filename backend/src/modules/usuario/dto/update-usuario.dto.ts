import { PartialType, OmitType } from '@nestjs/mapped-types';
import { IsIn, IsOptional, IsString, MinLength } from 'class-validator';
import { CreateUsuarioDto } from './create-usuario.dto';
import { Role } from '../../../common/enums/role.enum';

export class UpdateUsuarioDto extends PartialType(
  OmitType(CreateUsuarioDto, ['senha', 'role'] as const),
) {
  @IsOptional()
  @IsIn([Role.BARBEIRO], { message: 'Papel inválido. Use BARBEIRO.' })
  role?: Role;

  @IsOptional()
  @IsString({ message: 'A senha deve ser um texto.' })
  @MinLength(6, { message: 'A senha deve ter no mínimo 6 caracteres.' })
  senha?: string;
}
