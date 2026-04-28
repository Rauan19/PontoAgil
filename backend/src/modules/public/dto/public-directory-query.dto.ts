import { Transform } from 'class-transformer';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class PublicDirectoryQueryDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : ''))
  @IsString({ message: 'Informe um termo de busca.' })
  @MinLength(2, { message: 'Digite ao menos 2 caracteres para buscar.' })
  @MaxLength(64, { message: 'Busca muito longa.' })
  q: string;
}
