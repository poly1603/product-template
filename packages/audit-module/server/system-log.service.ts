import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { PrismaService } from '@product/server-common';
import type { ISystemLogService, SystemLogEntry } from '@product/core';

/** 缓冲区大小上限 */
const BUFFER_MAX = 100;
/** 刷新间隔 (ms) */
const FLUSH_INTERVAL = 5000;

export interface SystemLogQueryDto {
  page?: number;
  pageSize?: number;
  level?: string;
  category?: string;
  method?: string;
  statusCode?: number;
  startDate?: string;
  endDate?: string;
  search?: string;
  requestId?: string;
}

@Injectable()
export class SystemLogService implements ISystemLogService, OnModuleDestroy {
  private readonly logger = new Logger('SystemLogService');
  private buffer: SystemLogEntry[] = [];
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor(private readonly prisma: PrismaService) {
    this.timer = setInterval(() => this.flush(), FLUSH_INTERVAL);
  }

  /** 写入一条日志（非阻塞，放入缓冲区） */
  write(entry: SystemLogEntry): void {
    this.buffer.push(entry);
    if (this.buffer.length >= BUFFER_MAX) {
      void this.flush();
    }
  }

  /** 刷新缓冲区到数据库 */
  private async flush(): Promise<void> {
    if (this.buffer.length === 0) return;
    if (!this.prisma.isConnected) {
      this.buffer = [];
      return;
    }

    const entries = this.buffer;
    this.buffer = [];

    try {
      await this.prisma.systemLog.createMany({
        data: entries.map((e) => ({
          level: e.level,
          category: e.category,
          message: e.message,
          method: e.method,
          url: e.url ? e.url.substring(0, 2048) : null,
          statusCode: e.statusCode,
          duration: e.duration,
          ip: e.ip,
          userId: e.userId,
          requestId: e.requestId,
          userAgent: e.userAgent,
          stack: e.stack,
          errorCode: e.errorCode,
        })),
      });
    } catch (err) {
      this.logger.error(`Failed to flush system logs (${entries.length} entries): ${err}`);
    }
  }

  async onModuleDestroy() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    await this.flush();
  }

  // ===== 查询 API =====

  async findAll(query: SystemLogQueryDto) {
    if (!this.prisma.isConnected) {
      return { items: [], total: 0, page: 1, pageSize: 20, totalPages: 0 };
    }

    const page = Number(query.page) || 1;
    const pageSize = Math.min(Number(query.pageSize) || 20, 100);
    const where: any = {};

    if (query.level) where.level = query.level;
    if (query.category) where.category = query.category;
    if (query.method) where.method = query.method;
    if (query.requestId) where.requestId = query.requestId;
    if (query.statusCode) where.statusCode = Number(query.statusCode);
    if (query.startDate || query.endDate) {
      where.createdAt = {};
      if (query.startDate) where.createdAt.gte = new Date(query.startDate);
      if (query.endDate) where.createdAt.lte = new Date(query.endDate);
    }
    if (query.search) {
      where.OR = [
        { message: { contains: query.search } },
        { url: { contains: query.search } },
        { requestId: { contains: query.search } },
      ];
    }

    const [total, items] = await Promise.all([
      this.prisma.systemLog.count({ where }),
      this.prisma.systemLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async getStats() {
    if (!this.prisma.isConnected) {
      return { total: 0, today: 0, byLevel: {}, errors: 0 };
    }

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [total, today, errors, byLevel] = await Promise.all([
      this.prisma.systemLog.count(),
      this.prisma.systemLog.count({ where: { createdAt: { gte: todayStart } } }),
      this.prisma.systemLog.count({ where: { level: 'ERROR', createdAt: { gte: todayStart } } }),
      this.prisma.systemLog.groupBy({
        by: ['level'],
        _count: true,
        where: { createdAt: { gte: todayStart } },
      }),
    ]);

    return {
      total,
      today,
      errors,
      byLevel: byLevel.reduce((acc: Record<string, number>, item: any) => {
        acc[item.level] = item._count;
        return acc;
      }, {}),
    };
  }

  /** 清理指定天数之前的旧日志 */
  async cleanup(days: number) {
    if (!this.prisma.isConnected) return { deleted: 0 };

    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);

    const result = await this.prisma.systemLog.deleteMany({
      where: { createdAt: { lt: cutoff } },
    });

    this.logger.log(`Cleaned up ${result.count} system logs older than ${days} days`);
    return { deleted: result.count };
  }
}
