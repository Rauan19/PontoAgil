import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateBloqueioDto {
  /** ISO string */
  @IsString()
  inicio: string;

  /** ISO string */
  @IsString()
  fim: string;

  @IsOptional()
  @IsString()
  @MaxLength(140)
  motivo?: string;
}

