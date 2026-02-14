import { Injectable, Inject, Optional } from '@nestjs/common';
import { PrismaService } from '@product/server-common';
import { CONFIG_SERVICE, type IConfigService } from '@product/core';

interface CreateSessionDto {
  userId: string;
  token: string;
  refreshToken?: string;
  device?: string;
  deviceName?: string;
  os?: string;
  browser?: string;
  ip?: string;
  expiresAt: Date;
}

@Injectable()
export class SessionService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() @Inject(CONFIG_SERVICE) private readonly configService: IConfigService | null,
  ) {}

  /** 创建会话 */
  async create(dto: CreateSessionDto) {
    if (!this.prisma.isConnected) return null;

    const loginMode = await this.getLoginMode();

    if (loginMode === 'single') {
      await this.prisma.userSession.updateMany({
        where: { userId: dto.userId, isActive: true },
        data: { isActive: false },
      });
    } else if (loginMode === 'limited') {
      const maxSessions = await this.getMaxSessions();
      const activeSessions = await this.prisma.userSession.findMany({
        where: { userId: dto.userId, isActive: true },
        orderBy: { createdAt: 'asc' },
      });

      if (activeSessions.length >= maxSessions) {
        const toDeactivate = activeSessions.slice(0, activeSessions.length - maxSessions + 1);
        await this.prisma.userSession.updateMany({
          where: { id: { in: toDeactivate.map(s => s.id) } },
          data: { isActive: false },
        });
      }
    }

    return this.prisma.userSession.create({
      data: {
        userId: dto.userId,
        token: dto.token,
        refreshToken: dto.refreshToken,
        device: dto.device,
        deviceName: dto.deviceName,
        os: dto.os,
        browser: dto.browser,
        ip: dto.ip,
        location: await this.getLocationByIp(dto.ip),
        expiresAt: dto.expiresAt,
      },
    });
  }

  /** 会话验证状态 */
  static readonly SESSION_VALID = 'valid' as const;
  static readonly SESSION_NOT_FOUND = 'not_found' as const;
  static readonly SESSION_REVOKED = 'revoked' as const;
  static readonly SESSION_EXPIRED = 'expired' as const;

  /** 验证会话是否有效，返回状态 */
  async validate(token: string): Promise<'valid' | 'not_found' | 'revoked' | 'expired'> {
    if (!this.prisma.isConnected) return 'valid';

    const session = await this.prisma.userSession.findUnique({
      where: { token },
    });

    if (!session) return 'not_found';
    if (session.revokedAt || !session.isActive) return 'revoked';
    if (new Date() > session.expiresAt) return 'expired';

    await this.prisma.userSession.update({
      where: { token },
      data: { lastActiveAt: new Date() },
    });

    return 'valid';
  }

  /** 获取用户的所有活跃会话 */
  async getActiveSessions(userId: string) {
    if (!this.prisma.isConnected) return [];

    return this.prisma.userSession.findMany({
      where: {
        userId,
        isActive: true,
        expiresAt: { gt: new Date() },
      },
      orderBy: { lastActiveAt: 'desc' },
    });
  }

  /** 注销单个会话 */
  async revoke(token: string) {
    if (!this.prisma.isConnected) return;

    await this.prisma.userSession.update({
      where: { token },
      data: { isActive: false },
    });
  }

  /** 注销用户的所有会话 */
  async revokeAll(userId: string) {
    if (!this.prisma.isConnected) return;

    await this.prisma.userSession.updateMany({
      where: { userId },
      data: { isActive: false },
    });
  }

  /** 注销用户的其他会话（保留当前） */
  async revokeOthers(userId: string, currentToken: string) {
    if (!this.prisma.isConnected) return;

    await this.prisma.userSession.updateMany({
      where: {
        userId,
        token: { not: currentToken },
      },
      data: { isActive: false },
    });
  }

  /** 清理过期会话 */
  async cleanupExpired(): Promise<number> {
    if (!this.prisma.isConnected) return 0;

    const result = await this.prisma.userSession.deleteMany({
      where: {
        OR: [
          { expiresAt: { lt: new Date() } },
          { isActive: false, lastActiveAt: { lt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } },
        ],
      },
    });
    return result.count;
  }

  /** 管理员：获取所有活跃会话（分页） */
  async getAllSessions(params: {
    page?: number;
    pageSize?: number;
    userId?: string;
    search?: string;
    currentToken?: string;
  }) {
    if (!this.prisma.isConnected) {
      return { items: [], total: 0 };
    }

    const { page = 1, pageSize = 20, userId, search, currentToken } = params;
    const where: any = {
      isActive: true,
      expiresAt: { gt: new Date() },
    };

    if (userId) {
      where.userId = userId;
    }

    if (search) {
      where.user = {
        OR: [
          { email: { contains: search } },
          { name: { contains: search } },
        ],
      };
    }

    const [items, total] = await Promise.all([
      this.prisma.userSession.findMany({
        where,
        include: {
          user: {
            select: { id: true, email: true, name: true, avatar: true },
          },
        },
        orderBy: { lastActiveAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.userSession.count({ where }),
    ]);

    const safeItems = items.map(s => ({
      ...s,
      isCurrent: s.token === currentToken,
      token: s.token.substring(0, 20) + '...',
      refreshToken: undefined,
    }));

    return {
      items: safeItems,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  /** 通过 ID 查找会话 */
  async findById(sessionId: string) {
    if (!this.prisma.isConnected) return null;
    return this.prisma.userSession.findUnique({ where: { id: sessionId } });
  }

  /** 管理员：强制踢出指定会话 */
  async revokeById(sessionId: string) {
    if (!this.prisma.isConnected) return { success: false };

    await this.prisma.userSession.update({
      where: { id: sessionId },
      data: { isActive: false, revokedAt: new Date() },
    });
    return { success: true };
  }

  /** 获取会话统计 */
  async getStats() {
    if (!this.prisma.isConnected) {
      return { activeSessions: 0, activeUsers: 0 };
    }

    const now = new Date();
    const [activeSessions, activeUsers] = await Promise.all([
      this.prisma.userSession.count({
        where: { isActive: true, expiresAt: { gt: now } },
      }),
      this.prisma.userSession.groupBy({
        by: ['userId'],
        where: { isActive: true, expiresAt: { gt: now } },
      }).then(r => r.length),
    ]);

    return { activeSessions, activeUsers };
  }

  /** 获取登录模式 */
  private async getLoginMode(): Promise<'single' | 'multi' | 'limited'> {
    try {
      const config = await this.configService?.getSystemConfig('login', 'mode');
      if (config === 'single' || config === 'multi' || config === 'limited') {
        return config;
      }
    } catch {}
    return 'multi';
  }

  /** 获取最大会话数（limited模式） */
  private async getMaxSessions(): Promise<number> {
    try {
      const config = await this.configService?.getSystemConfig('login', 'maxSessions');
      const num = parseInt(config || '5', 10);
      return isNaN(num) ? 5 : num;
    } catch {}
    return 5;
  }

  /** 通过IP获取地理位置 */
  private async getLocationByIp(ip?: string): Promise<string | null> {
    if (!ip) return null;
    if (ip === '127.0.0.1' || ip === '::1' || ip?.startsWith('192.168.') || ip?.startsWith('10.')) {
      return '本地网络';
    }
    return null;
  }
}
