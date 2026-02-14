import { Injectable, Logger } from '@nestjs/common';
import { BusinessException } from '@product/core';
import { PrismaService } from '@product/server-common';
import { NotificationGateway } from './notification.gateway';

// ===== DTO Interfaces =====

export interface CreateNotificationDto {
  title: string;
  content: string;
  type?: 'SYSTEM' | 'PERSONAL' | 'ANNOUNCEMENT';
  priority?: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
  scope?: 'ALL' | 'ROLE' | 'USER';
  scopeTarget?: string[];  // 角色名或用户 ID 列表
  expiresAt?: string;
  metadata?: Record<string, any>;
  /** 创建后立即发布 */
  publish?: boolean;
}

export interface UpdateNotificationDto {
  title?: string;
  content?: string;
  type?: 'SYSTEM' | 'PERSONAL' | 'ANNOUNCEMENT';
  priority?: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
  scope?: 'ALL' | 'ROLE' | 'USER';
  scopeTarget?: string[];
  expiresAt?: string | null;
  metadata?: Record<string, any> | null;
}

export interface NotificationQueryDto {
  page?: number;
  pageSize?: number;
  type?: string;
  priority?: string;
  scope?: string;
  isPublished?: string;
  search?: string;
}

export interface UserNotificationQueryDto {
  page?: number;
  pageSize?: number;
  isRead?: string;
  type?: string;
}

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: NotificationGateway,
  ) {}

  // ===== Admin CRUD =====

  /** 创建通知 */
  async create(senderId: string, dto: CreateNotificationDto) {
    const notification = await this.prisma.notification.create({
      data: {
        title: dto.title,
        content: dto.content,
        type: dto.type || 'SYSTEM',
        priority: dto.priority || 'NORMAL',
        scope: dto.scope || 'ALL',
        scopeTarget: dto.scopeTarget ? JSON.stringify(dto.scopeTarget) : null,
        senderId,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
        metadata: dto.metadata ? JSON.stringify(dto.metadata) : null,
      },
    });

    // 当 scope=USER 时，预创建接收人记录
    if (dto.scope === 'USER' && dto.scopeTarget && dto.scopeTarget.length > 0) {
      await this.prisma.notificationRecipient.createMany({
        data: dto.scopeTarget.map(userId => ({
          notificationId: notification.id,
          userId,
        })),
        skipDuplicates: true,
      });
    }

    // 创建后立即发布
    if (dto.publish) {
      return this.publish(notification.id);
    }

    return notification;
  }

  /** 更新通知（仅草稿状态可编辑） */
  async update(id: string, dto: UpdateNotificationDto) {
    const existing = await this.prisma.notification.findUnique({ where: { id } });
    if (!existing) throw BusinessException.notFound('通知不存在');
    if (existing.isPublished) throw BusinessException.badRequest('已发布的通知不可编辑，请先撤回');

    const data: any = {};
    if (dto.title !== undefined) data.title = dto.title;
    if (dto.content !== undefined) data.content = dto.content;
    if (dto.type !== undefined) data.type = dto.type;
    if (dto.priority !== undefined) data.priority = dto.priority;
    if (dto.scope !== undefined) data.scope = dto.scope;
    if (dto.scopeTarget !== undefined) data.scopeTarget = JSON.stringify(dto.scopeTarget);
    if (dto.expiresAt !== undefined) data.expiresAt = dto.expiresAt ? new Date(dto.expiresAt) : null;
    if (dto.metadata !== undefined) data.metadata = dto.metadata ? JSON.stringify(dto.metadata) : null;

    const updated = await this.prisma.notification.update({ where: { id }, data });

    // 如果 scope 变更为 USER, 重建接收人记录
    if (dto.scope === 'USER' && dto.scopeTarget) {
      await this.prisma.notificationRecipient.deleteMany({ where: { notificationId: id } });
      await this.prisma.notificationRecipient.createMany({
        data: dto.scopeTarget.map(userId => ({
          notificationId: id,
          userId,
        })),
        skipDuplicates: true,
      });
    }

    return updated;
  }

  /** 删除通知 */
  async delete(id: string) {
    const existing = await this.prisma.notification.findUnique({ where: { id } });
    if (!existing) throw BusinessException.notFound('通知不存在');

    await this.prisma.notification.delete({ where: { id } });
    return { success: true };
  }

  /** 发布通知 */
  async publish(id: string) {
    const notification = await this.prisma.notification.findUnique({ where: { id } });
    if (!notification) throw BusinessException.notFound('通知不存在');
    if (notification.isPublished) throw BusinessException.badRequest('通知已发布');

    const updated = await this.prisma.notification.update({
      where: { id },
      data: { isPublished: true, publishedAt: new Date() },
    });

    // SSE 推送给在线用户
    this.pushNotification(updated);

    return updated;
  }

  /** 撤回通知 */
  async unpublish(id: string) {
    const notification = await this.prisma.notification.findUnique({ where: { id } });
    if (!notification) throw BusinessException.notFound('通知不存在');
    if (!notification.isPublished) throw BusinessException.badRequest('通知未发布');

    return this.prisma.notification.update({
      where: { id },
      data: { isPublished: false, publishedAt: null },
    });
  }

  /** 管理端分页查询 */
  async findAll(query: NotificationQueryDto) {
    const page = Number(query.page) || 1;
    const pageSize = Math.min(Number(query.pageSize) || 10, 100);
    const skip = (page - 1) * pageSize;

    const where: any = {};
    if (query.type) where.type = query.type;
    if (query.priority) where.priority = query.priority;
    if (query.scope) where.scope = query.scope;
    if (query.isPublished !== undefined && query.isPublished !== '') {
      where.isPublished = query.isPublished === 'true';
    }
    if (query.search) {
      where.title = { contains: query.search };
    }

    const [items, total] = await Promise.all([
      this.prisma.notification.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        include: {
          sender: { select: { id: true, name: true, email: true } },
          _count: { select: { recipients: true } },
        },
      }),
      this.prisma.notification.count({ where }),
    ]);

    return {
      items: items.map((n: any) => ({
        ...n,
        scopeTarget: n.scopeTarget ? JSON.parse(n.scopeTarget) : null,
        metadata: n.metadata ? JSON.parse(n.metadata) : null,
        recipientCount: n._count.recipients,
        _count: undefined,
      })),
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  /** 获取通知详情 */
  async findById(id: string) {
    const notification = await this.prisma.notification.findUnique({
      where: { id },
      include: {
        sender: { select: { id: true, name: true, email: true } },
        _count: { select: { recipients: { where: { isRead: true } } } },
      },
    });
    if (!notification) throw BusinessException.notFound('通知不存在');

    return {
      ...notification,
      scopeTarget: notification.scopeTarget ? JSON.parse(notification.scopeTarget) : null,
      metadata: notification.metadata ? JSON.parse(notification.metadata) : null,
      readCount: (notification as any)._count.recipients,
      _count: undefined,
    };
  }

  /** 获取通知统计 */
  async getStats() {
    const [total, published, draft, byType] = await Promise.all([
      this.prisma.notification.count(),
      this.prisma.notification.count({ where: { isPublished: true } }),
      this.prisma.notification.count({ where: { isPublished: false } }),
      this.prisma.notification.groupBy({
        by: ['type'],
        _count: true,
      }),
    ]);

    return {
      total,
      published,
      draft,
      byType: byType.reduce((acc: Record<string, number>, item: any) => {
        acc[item.type] = item._count;
        return acc;
      }, {}),
      onlineUsers: this.gateway.getOnlineUserCount(),
      onlineConnections: this.gateway.getClientCount(),
    };
  }

  // ===== User API =====

  /** 获取用户通知列表（合并全局通知和个人通知） */
  async getUserNotifications(userId: string, query: UserNotificationQueryDto) {
    const page = Number(query.page) || 1;
    const pageSize = Math.min(Number(query.pageSize) || 10, 100);
    const skip = (page - 1) * pageSize;

    // 构建查询条件：已发布 + 未过期 + (全局广播 OR 用户是接收人)
    const now = new Date();
    const baseWhere: any = {
      isPublished: true,
      OR: [
        { expiresAt: null },
        { expiresAt: { gt: now } },
      ],
    };

    if (query.type) {
      baseWhere.type = query.type;
    }

    // 查询该用户的所有通知 (全局 + 定向)
    const notificationWhere: any = {
      ...baseWhere,
      AND: [
        {
          OR: [
            { scope: 'ALL' },
            {
              recipients: {
                some: { userId, isDeleted: false },
              },
            },
          ],
        },
      ],
    };

    // 排除用户已删除的全局通知
    const deletedGlobalIds = await this.prisma.notificationRecipient.findMany({
      where: { userId, isDeleted: true },
      select: { notificationId: true },
    });
    if (deletedGlobalIds.length > 0) {
      notificationWhere.id = {
        notIn: deletedGlobalIds.map((r: any) => r.notificationId),
      };
    }

    const [notifications, total] = await Promise.all([
      this.prisma.notification.findMany({
        where: notificationWhere,
        skip,
        take: pageSize,
        orderBy: { publishedAt: 'desc' },
        select: {
          id: true,
          title: true,
          content: true,
          type: true,
          priority: true,
          publishedAt: true,
          expiresAt: true,
          metadata: true,
          recipients: {
            where: { userId },
            select: { isRead: true, readAt: true },
          },
        },
      }),
      this.prisma.notification.count({ where: notificationWhere }),
    ]);

    const items = notifications.map((n: any) => {
      const recipient = n.recipients[0];
      return {
        id: n.id,
        title: n.title,
        content: n.content,
        type: n.type,
        priority: n.priority,
        publishedAt: n.publishedAt,
        expiresAt: n.expiresAt,
        metadata: n.metadata ? JSON.parse(n.metadata) : null,
        isRead: recipient?.isRead ?? false,
        readAt: recipient?.readAt ?? null,
      };
    });

    // 按已读状态过滤（在应用层过滤，因为全局通知可能没有 recipient 记录）
    let filteredItems = items;
    if (query.isRead === 'true') {
      filteredItems = items.filter(i => i.isRead);
    } else if (query.isRead === 'false') {
      filteredItems = items.filter(i => !i.isRead);
    }

    return {
      items: filteredItems,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  /** 获取用户未读通知数 */
  async getUserUnreadCount(userId: string) {
    const now = new Date();

    // 全局通知中未读的（没有 recipient 记录 或 isRead=false）
    const allNotifications = await this.prisma.notification.findMany({
      where: {
        isPublished: true,
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
        AND: [
          {
            OR: [
              { scope: 'ALL' },
              { recipients: { some: { userId, isDeleted: false } } },
            ],
          },
        ],
      },
      select: {
        id: true,
        recipients: {
          where: { userId },
          select: { isRead: true, isDeleted: true },
        },
      },
    });

    let unreadCount = 0;
    for (const n of allNotifications) {
      const r = n.recipients[0];
      if (r?.isDeleted) continue;
      if (!r || !r.isRead) unreadCount++;
    }

    return { unreadCount };
  }

  /** 标记单条通知已读 */
  async markAsRead(userId: string, notificationId: string) {
    await this.prisma.notificationRecipient.upsert({
      where: {
        notificationId_userId: { notificationId, userId },
      },
      update: { isRead: true, readAt: new Date() },
      create: {
        notificationId,
        userId,
        isRead: true,
        readAt: new Date(),
      },
    });
    return { success: true };
  }

  /** 批量标记已读 */
  async batchMarkAsRead(userId: string, notificationIds: string[]) {
    // 对于已有记录的，更新
    await this.prisma.notificationRecipient.updateMany({
      where: {
        notificationId: { in: notificationIds },
        userId,
        isRead: false,
      },
      data: { isRead: true, readAt: new Date() },
    });

    // 对于没有记录的（全局通知），创建记录
    const existing = await this.prisma.notificationRecipient.findMany({
      where: {
        notificationId: { in: notificationIds },
        userId,
      },
      select: { notificationId: true },
    });
    const existingIds = new Set(existing.map((r: any) => r.notificationId));
    const missingIds = notificationIds.filter(id => !existingIds.has(id));

    if (missingIds.length > 0) {
      await this.prisma.notificationRecipient.createMany({
        data: missingIds.map(notificationId => ({
          notificationId,
          userId,
          isRead: true,
          readAt: new Date(),
        })),
        skipDuplicates: true,
      });
    }

    return { success: true, count: notificationIds.length };
  }

  /** 全部标记已读 */
  async markAllAsRead(userId: string) {
    const now = new Date();

    // 获取用户所有未读通知
    const unreadNotifications = await this.prisma.notification.findMany({
      where: {
        isPublished: true,
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
        AND: [
          {
            OR: [
              { scope: 'ALL' },
              { recipients: { some: { userId, isDeleted: false } } },
            ],
          },
        ],
      },
      select: { id: true },
    });

    const ids = unreadNotifications.map((n: any) => n.id);
    if (ids.length > 0) {
      await this.batchMarkAsRead(userId, ids);
    }

    return { success: true, count: ids.length };
  }

  /** 用户删除通知（软删除） */
  async deleteForUser(userId: string, notificationId: string) {
    await this.prisma.notificationRecipient.upsert({
      where: {
        notificationId_userId: { notificationId, userId },
      },
      update: { isDeleted: true },
      create: {
        notificationId,
        userId,
        isDeleted: true,
      },
    });
    return { success: true };
  }

  // ===== SSE Push =====

  /** 发布通知后推送给在线用户 */
  private pushNotification(notification: any) {
    const payload = {
      id: notification.id,
      title: notification.title,
      type: notification.type,
      priority: notification.priority,
      publishedAt: notification.publishedAt,
    };

    if (notification.scope === 'ALL') {
      this.gateway.sendToAll('notification', payload);
    } else if (notification.scope === 'USER' && notification.scopeTarget) {
      try {
        const userIds = JSON.parse(notification.scopeTarget);
        this.gateway.sendToUsers(userIds, 'notification', payload);
      } catch {
        this.logger.warn('Failed to parse scopeTarget for SSE push');
      }
    }
    // ROLE scope: 需要查询角色对应用户，暂时推送给所有在线用户
    else if (notification.scope === 'ROLE') {
      this.gateway.sendToAll('notification', payload);
    }
  }
}
