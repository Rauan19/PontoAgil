import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class ListClientesQueryDto {
  @IsOptional()
  @IsString()
  nome?: string;

  @IsOptional()
  @IsString()
  telefone?: string;

  @IsOptional()
  @IsInt({ message: 'pagina deve ser um inteiro.' })
  @Min(1, { message: 'pagina deve ser >= 1.' })
  pagina?: number;

  @IsOptional()
  @IsInt({ message: 'limite deve ser um inteiro.' })
  @Min(1, { message: 'limite deve ser >= 1.' })
  @Max(100, { message: 'limite máximo é 100.' })
  limite?: number;
}
