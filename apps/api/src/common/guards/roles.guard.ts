import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY, IS_PUBLIC_KEY, PERMISSIONS_KEY } from '../decorators/roles.decorator';

/**
 * 角色守卫
 * 检查用户是否具有访问路由所需的角色
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // 检查是否是公开路由
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    // 获取路由所需的角色
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    
    // 如果没有指定角色要求，则允许访问
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    // 获取当前用户
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('没有权限访问此资源');
    }

    // 检查用户角色
    const hasRole = requiredRoles.some(role => {
      // 支持检查 role 字段
      if (user.role === role) return true;
      // 支持检查 group.code 字段
      if (user.group?.code === role) return true;
      // 支持检查 roles 数组
      if (Array.isArray(user.roles) && user.roles.includes(role)) return true;
      return false;
    });

    if (!hasRole) {
      throw new ForbiddenException('没有权限访问此资源');
    }

    return true;
  }
}

/**
 * 权限守卫
 * 检查用户是否具有访问路由所需的权限
 */
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // 检查是否是公开路由
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    // 获取路由所需的权限
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    
    // 如果没有指定权限要求，则允许访问
    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true;
    }

    // 获取当前用户
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('没有权限访问此资源');
    }

    // 管理员默认拥有所有权限
    if (user.role === 'ADMIN' || user.group?.code === 'SUPER_ADMIN') {
      return true;
    }

    // 获取用户权限列表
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

    // 检查是否具有所需权限
    const hasPermission = requiredPermissions.every(permission => 
      userPermissions.includes(permission) || userPermissions.includes('*')
    );

    if (!hasPermission) {
      throw new ForbiddenException('没有权限执行此操作');
    }

    return true;
  }
}

/**
 * 管理员守卫
 * 仅允许管理员访问
 */
@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('没有权限访问此资源');
    }

    const isAdmin = user.role === 'ADMIN' || 
                   user.group?.code === 'SUPER_ADMIN' || 
                   user.group?.code === 'ADMIN';

    if (!isAdmin) {
      throw new ForbiddenException('仅管理员可访问');
    }

    return true;
  }
}
