import { IsEmail, IsOptional, IsString, MaxLength } from 'class-validator';

export class LoginDto {
  @IsEmail({}, { message: 'Informe um e-mail válido.' })
  email: string;

  @IsString({ message: 'A senha deve ser um texto.' })
  senha: string;

  /** Slug da barbearia (ex.: do link /agendar/rauanbarber). Obrigatório se o e-mail existir em mais de uma loja. */
  @IsOptional()
  @IsString()
  @MaxLength(120, { message: 'Slug da barbearia muito longo.' })
  tenantSlug?: string;
}
