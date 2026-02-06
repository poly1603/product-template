import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY, IS_PUBLIC_KEY, PERMISSIONS_KEY } from '@product/core';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) return true;

    const request = context.switchToHttp().getRequest();
    const user = request.user;
    if (!user) throw new ForbiddenException('没有权限访问此资源');

    const hasRole = requiredRoles.some(role => {
      if (user.role === role) return true;
      if (user.group?.code === role) return true;
      if (Array.isArray(user.roles) && user.roles.includes(role)) return true;
      return false;
    });

    if (!hasRole) throw new ForbiddenException('没有权限访问此资源');
    return true;
  }
}

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredPermissions || requiredPermissions.length === 0) return true;

    const request = context.switchToHttp().getRequest();
    const user = request.user;
    if (!user) throw new ForbiddenException('没有权限访问此资源');

    if (user.role === 'ADMIN' || user.group?.code === 'SUPER_ADMIN') return true;

    let userPermissions: string[] = [];
    if (user.group?.permissions) {
      try {
        userPermissions = typeof user.group.permissions === 'string'
          ? JSON.parse(user.group.permissions)
          : user.group.permissions;
      } catch {
        userPermissions = [];
      }
    }

    const hasPermission = requiredPermissions.every(permission =>
      userPermissions.includes(permission) || userPermissions.includes('*')
    );

    if (!hasPermission) throw new ForbiddenException('没有权限执行此操作');
    return true;
  }
}

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    if (!user) throw new ForbiddenException('没有权限访问此资源');

    const isAdmin = user.role === 'ADMIN' ||
                   user.group?.code === 'SUPER_ADMIN' ||
                   user.group?.code === 'ADMIN';

    if (!isAdmin) throw new ForbiddenException('仅管理员可访问');
    return true;
  }
}
