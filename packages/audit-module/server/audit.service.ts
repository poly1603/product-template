import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '@product/server-common';
import { AuditAction, AuditTarget } from '@product/core';
import type { IAuditService, AuditLogData, AuditContext } from '@product/core';

export { AuditAction, AuditTarget };
export type { AuditLogData, AuditContext };

export interface AuditLogQueryDto {
  page?: number;
  pageSize?: number;
  userId?: string;
  action?: string;
  target?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
}

@Injectable()
export class AuditService implements IAuditService {
  private readonly logger = new Logger('AuditService');

  constructor(private readonly prisma: PrismaService) {}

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

  async logCreate(
    target: string,
    targetId: string,
    userId?: string,
    details?: Record<string, any>,
    context?: AuditContext,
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

  async logUpdate(
    target: string,
    targetId: string,
    changes: { before?: any; after?: any },
    userId?: string,
    context?: AuditContext,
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

  async logDelete(
    target: string,
    targetId: string,
    userId?: string,
    details?: Record<string, any>,
    context?: AuditContext,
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

  async logLogin(
    userId: string,
    success: boolean,
    context?: AuditContext & { reason?: string },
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

  async logConfigChange(
    target: string,
    changes: { before?: any; after?: any },
    userId?: string,
    context?: AuditContext,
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

  // ===== 查询 API =====

  async findAll(query: AuditLogQueryDto) {
    if (!this.prisma.isConnected) {
      return { items: [], total: 0, page: 1, pageSize: 10, totalPages: 0 };
    }

    const page = Number(query.page) || 1;
    const pageSize = Math.min(Number(query.pageSize) || 20, 100);
    const where: any = {};

    if (query.userId) where.userId = query.userId;
    if (query.action) where.action = query.action;
    if (query.target) where.target = query.target;
    if (query.startDate || query.endDate) {
      where.createdAt = {};
      if (query.startDate) where.createdAt.gte = new Date(query.startDate);
      if (query.endDate) where.createdAt.lte = new Date(query.endDate);
    }
    if (query.search) {
      where.OR = [
        { target: { contains: query.search } },
        { targetId: { contains: query.search } },
        { action: { contains: query.search } },
      ];
    }

    const [total, items] = await Promise.all([
      this.prisma.auditLog.count({ where }),
      this.prisma.auditLog.findMany({
        where,
        include: {
          user: { select: { id: true, email: true, name: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return {
      items: items.map((item: any) => ({
        ...item,
        details: item.details ? JSON.parse(item.details) : null,
      })),
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async findByUser(userId: string, limit = 50) {
    if (!this.prisma.isConnected) return [];
    const logs = await this.prisma.auditLog.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return logs.map((log: any) => ({
      ...log,
      details: log.details ? JSON.parse(log.details) : null,
    }));
  }

  async findByTarget(target: string, targetId: string, limit = 50) {
    if (!this.prisma.isConnected) return [];
    const logs = await this.prisma.auditLog.findMany({
      where: { target, targetId },
      include: {
        user: { select: { id: true, email: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return logs.map((log: any) => ({
      ...log,
      details: log.details ? JSON.parse(log.details) : null,
    }));
  }

  async getStats() {
    if (!this.prisma.isConnected) {
      return { total: 0, today: 0, byAction: {}, byTarget: {} };
    }

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [total, today, byAction, byTarget] = await Promise.all([
      this.prisma.auditLog.count(),
      this.prisma.auditLog.count({ where: { createdAt: { gte: todayStart } } }),
      this.prisma.auditLog.groupBy({ by: ['action'], _count: true, orderBy: { _count: { action: 'desc' } }, take: 10 }),
      this.prisma.auditLog.groupBy({ by: ['target'], _count: true, orderBy: { _count: { target: 'desc' } }, take: 10 }),
    ]);

    return {
      total,
      today,
      byAction: byAction.reduce((acc: Record<string, number>, item: any) => {
        acc[item.action] = item._count;
        return acc;
      }, {}),
      byTarget: byTarget.reduce((acc: Record<string, number>, item: any) => {
        acc[item.target] = item._count;
        return acc;
      }, {}),
    };
  }
}
