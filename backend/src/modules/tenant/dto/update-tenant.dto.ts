import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class UpdateTenantDto {
  @IsOptional()
  @IsString({ message: 'O nome deve ser um texto.' })
  nome?: string;

  @IsOptional()
  @IsString({ message: 'O slug deve ser um texto.' })
  @MinLength(2, { message: 'O slug deve ter ao menos 2 caracteres.' })
  @MaxLength(128, { message: 'O slug pode ter no máximo 128 caracteres.' })
  slug?: string;
}
