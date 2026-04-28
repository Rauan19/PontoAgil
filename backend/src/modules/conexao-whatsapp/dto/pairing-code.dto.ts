import { IsString, MinLength } from 'class-validator';

export class PairingCodeDto {
  @IsString()
  @MinLength(10)
  phoneNumber: string;
}

