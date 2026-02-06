import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditAction, AuditTarget, AUDIT_SERVICE } from '@product/core';
import type { IAuditService, AuditLogData, AuditContext } from '@product/core';

export { AuditAction, AuditTarget };
export type { AuditLogData, AuditContext };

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
          user: { select: { id: true, email: true, name: true } },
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
    return logs.map(log => ({
      ...log,
      details: log.details ? JSON.parse(log.details) : null,
    }));
  }
}
