import { IsOptional, IsString, MaxLength } from 'class-validator';

export class StartConnectionDto {
  @IsOptional()
  @IsString()
  @MaxLength(140)
  label?: string;
}

