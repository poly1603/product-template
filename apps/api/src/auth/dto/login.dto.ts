import { IsString, MinLength, IsOptional, IsNumber } from 'class-validator';

export class LoginDto {
  @IsString()
  @MinLength(3)
  email!: string;

  @IsString()
  @MinLength(6)
  password!: string;

  @IsOptional()
  @IsString()
  captchaToken?: string;

  @IsOptional()
  @IsNumber()
  captchaX?: number;
}
