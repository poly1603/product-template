import { Injectable, ExecutionContext } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { BusinessException, ErrorCodes } from '@product/core';

/**
 * JWT 认证守卫
 *
 * 放在 server-common 中供所有产品包使用。
 * 实际的 JWT 策略（JwtStrategy）由 auth-module 注册。
 *
 * 重写 handleRequest 以保留 BusinessException（如 SESSION_REVOKED），
 * 避免被 Passport 层吐掉细节错误码。
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  handleRequest<TUser = any>(err: any, user: TUser, info: any, context: ExecutionContext): TUser {
    // 保留 strategy 抛出的 BusinessException
    if (err instanceof BusinessException) {
      throw err;
    }
    if (err || !user) {
      throw new BusinessException(ErrorCodes.UNAUTHORIZED, '未登录或登录已过期');
    }
    return user;
  }
}
