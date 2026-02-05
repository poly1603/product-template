import { SetMetadata } from '@nestjs/common';
import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/**
 * 角色元数据键
 */
export const ROLES_KEY = 'roles';

/**
 * 角色装饰器
 * 用于标记需要特定角色才能访问的路由
 * @example @Roles('ADMIN', 'SUPER_ADMIN')
 */
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);

/**
 * 公开路由装饰器
 * 标记为公开的路由不需要认证
 */
export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

/**
 * 当前用户装饰器
 * 从请求中获取当前登录用户
 * @example @CurrentUser() user: User
 */
export const CurrentUser = createParamDecorator(
  (data: string | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user;
    return data ? user?.[data] : user;
  },
);

/**
 * 请求 IP 装饰器
 * 获取客户端真实 IP
 */
export const ClientIp = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return (
      request.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
      request.headers['x-real-ip'] ||
      request.ip ||
      request.connection?.remoteAddress
    );
  },
);

/**
 * 请求 ID 装饰器
 * 获取请求的唯一标识
 */
export const RequestId = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return request.requestId || request.headers['x-request-id'];
  },
);

/**
 * 需要权限装饰器
 * 用于标记需要特定权限才能访问的路由
 * @example @RequirePermissions('user:create', 'user:update')
 */
export const PERMISSIONS_KEY = 'permissions';
export const RequirePermissions = (...permissions: string[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);
