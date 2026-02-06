import { IsString, MinLength, IsOptional, IsNumber, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

class ClickPoint {
  @IsNumber()
  x!: number;

  @IsNumber()
  y!: number;
}

export class LoginDto {
  /** 账号（用户名、邮箱或手机号） */
  @IsString()
  @MinLength(2)
  account!: string;

  /** 密码 */
  @IsString()
  @MinLength(6)
  password!: string;

  @IsOptional()
  @IsString()
  captchaToken?: string;

  @IsOptional()
  @IsNumber()
  captchaX?: number;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ClickPoint)
  captchaClicks?: ClickPoint[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ClickPoint)
  captchaPath?: ClickPoint[];
}
