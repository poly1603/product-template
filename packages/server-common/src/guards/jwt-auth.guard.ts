import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * JWT 认证守卫
 *
 * 放在 server-common 中供所有产品包使用。
 * 实际的 JWT 策略（JwtStrategy）由 auth-module 注册。
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
