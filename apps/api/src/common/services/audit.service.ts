import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * 审计操作类型
 */
export enum AuditAction {
  CREATE = 'CREATE',
  UPDATE = 'UPDATE',
  DELETE = 'DELETE',
  LOGIN = 'LOGIN',
  LOGOUT = 'LOGOUT',
  EXPORT = 'EXPORT',
  IMPORT = 'IMPORT',
  VIEW = 'VIEW',
  BATCH_DELETE = 'BATCH_DELETE',
  STATUS_CHANGE = 'STATUS_CHANGE',
  PASSWORD_CHANGE = 'PASSWORD_CHANGE',
  CONFIG_CHANGE = 'CONFIG_CHANGE',
}

/**
 * 审计目标类型
 */
export enum AuditTarget {
  USER = 'user',
  ORGANIZATION = 'organization',
  USER_GROUP = 'user_group',
  SITE_CONFIG = 'site_config',
  PORTAL_CONFIG = 'portal_config',
  APP_CONFIG = 'app_config',
  APP_RELEASE = 'app_release',
  DOC_PAGE = 'doc_page',
  NAV_MENU = 'nav_menu',
  SYSTEM_CONFIG = 'system_config',
}

/**
 * 审计日志数据
 */
export interface AuditLogData {
  userId?: string;
  action: AuditAction | string;
  target: AuditTarget | string;
  targetId?: string;
  details?: Record<string, any>;
  ip?: string;
  userAgent?: string;
}

/**
 * 审计日志服务
 * 记录所有关键操作的审计日志
 */
@Injectable()
export class AuditService {
  private readonly logger = new Logger('AuditService');

  constructor(private readonly prisma: PrismaService) {}

  /**
   * 创建审计日志
   */
  async log(data: AuditLogData): Promise<void> {
    if (!this.prisma.isConnected) {
      this.logger.warn('Database not connected, skipping audit log');
      return;
    }

    try {
      await this.prisma.auditLog.create({
        data: {
          userId: data.userId,
          action: data.action,
          target: data.target,
          targetId: data.targetId,
          details: data.details ? JSON.stringify(data.details) : null,
          ip: data.ip,
          userAgent: data.userAgent,
        },
      });
    } catch (error) {
      this.logger.error(`Failed to create audit log: ${error}`);
    }
  }

  /**
   * 记录创建操作
   */
  async logCreate(
    target: AuditTarget | string,
    targetId: string,
    userId?: string,
    details?: Record<string, any>,
    context?: { ip?: string; userAgent?: string }
  ): Promise<void> {
    await this.log({
      userId,
      action: AuditAction.CREATE,
      target,
      targetId,
      details,
      ip: context?.ip,
      userAgent: context?.userAgent,
    });
  }

  /**
   * 记录更新操作
   */
  async logUpdate(
    target: AuditTarget | string,
    targetId: string,
    changes: { before?: any; after?: any },
    userId?: string,
    context?: { ip?: string; userAgent?: string }
  ): Promise<void> {
    await this.log({
      userId,
      action: AuditAction.UPDATE,
      target,
      targetId,
      details: { changes },
      ip: context?.ip,
      userAgent: context?.userAgent,
    });
  }

  /**
   * 记录删除操作
   */
  async logDelete(
    target: AuditTarget | string,
    targetId: string,
    userId?: string,
    details?: Record<string, any>,
    context?: { ip?: string; userAgent?: string }
  ): Promise<void> {
    await this.log({
      userId,
      action: AuditAction.DELETE,
      target,
      targetId,
      details,
      ip: context?.ip,
      userAgent: context?.userAgent,
    });
  }

  /**
   * 记录登录操作
   */
  async logLogin(
    userId: string,
    success: boolean,
    context?: { ip?: string; userAgent?: string; reason?: string }
  ): Promise<void> {
    await this.log({
      userId,
      action: AuditAction.LOGIN,
      target: AuditTarget.USER,
      targetId: userId,
      details: { success, reason: context?.reason },
      ip: context?.ip,
      userAgent: context?.userAgent,
    });
  }

  /**
   * 记录配置变更
   */
  async logConfigChange(
    target: AuditTarget | string,
    changes: { before?: any; after?: any },
    userId?: string,
    context?: { ip?: string; userAgent?: string }
  ): Promise<void> {
    await this.log({
      userId,
      action: AuditAction.CONFIG_CHANGE,
      target,
      details: { changes },
      ip: context?.ip,
      userAgent: context?.userAgent,
    });
  }

  /**
   * 查询审计日志
   */
  async findAll(params: {
    page?: number;
    pageSize?: number;
    userId?: string;
    action?: string;
    target?: string;
    startDate?: Date;
    endDate?: Date;
  }) {
    if (!this.prisma.isConnected) {
      return { items: [], total: 0, page: 1, pageSize: 10, totalPages: 0 };
    }

    const { page = 1, pageSize = 20, userId, action, target, startDate, endDate } = params;

    const where: any = {};
    if (userId) where.userId = userId;
    if (action) where.action = action;
    if (target) where.target = target;
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = startDate;
      if (endDate) where.createdAt.lte = endDate;
    }

    const [total, items] = await Promise.all([
      this.prisma.auditLog.count({ where }),
      this.prisma.auditLog.findMany({
        where,
        include: {
          user: {
            select: { id: true, email: true, name: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return {
      items: items.map(item => ({
        ...item,
        details: item.details ? JSON.parse(item.details) : null,
      })),
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  /**
   * 获取用户的操作日志
   */
  async findByUser(userId: string, limit = 50) {
    if (!this.prisma.isConnected) return [];

    const logs = await this.prisma.auditLog.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return logs.map(log => ({
      ...log,
      details: log.details ? JSON.parse(log.details) : null,
    }));
  }

  /**
   * 获取目标的操作历史
   */
  async findByTarget(target: string, targetId: string, limit = 50) {
    if (!this.prisma.isConnected) return [];

    const logs = await this.prisma.auditLog.findMany({
      where: { target, targetId },
      include: {
        user: {
          select: { id: true, email: true, name: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return logs.map(log => ({
      ...log,
      details: log.details ? JSON.parse(log.details) : null,
    }));
  }
}
