import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ConfigService } from '../config/config.service';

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
    private readonly configService: ConfigService,
  ) {}

  /**
   * 创建会话
   */
  async create(dto: CreateSessionDto) {
    if (!this.prisma.isConnected) return null;

    // 检查登录模式
    const loginMode = await this.getLoginMode();
    
    if (loginMode === 'single') {
      // 单点登录：先删除该用户的所有其他会话
      await this.prisma.userSession.updateMany({
        where: { userId: dto.userId, isActive: true },
        data: { isActive: false },
      });
    } else if (loginMode === 'limited') {
      // 限制登录数量：超出时删除最早的会话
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
    // multi 模式不做限制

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

  /**
   * 验证会话是否有效
   */
  async validate(token: string): Promise<boolean> {
    if (!this.prisma.isConnected) return true;

    const session = await this.prisma.userSession.findUnique({
      where: { token },
    });

    if (!session) return false;
    if (!session.isActive) return false;
    if (new Date() > session.expiresAt) return false;

    // 更新最后活跃时间
    await this.prisma.userSession.update({
      where: { token },
      data: { lastActiveAt: new Date() },
    });

    return true;
  }

  /**
   * 获取用户的所有活跃会话
   */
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

  /**
   * 注销单个会话
   */
  async revoke(token: string) {
    if (!this.prisma.isConnected) return;

    await this.prisma.userSession.update({
      where: { token },
      data: { isActive: false },
    });
  }

  /**
   * 注销用户的所有会话
   */
  async revokeAll(userId: string) {
    if (!this.prisma.isConnected) return;

    await this.prisma.userSession.updateMany({
      where: { userId },
      data: { isActive: false },
    });
  }

  /**
   * 注销用户的其他会话（保留当前）
   */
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

  /**
   * 清理过期会话
   */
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

  /**
   * 获取登录模式
   */
  private async getLoginMode(): Promise<'single' | 'multi' | 'limited'> {
    try {
      const config = await this.configService.getSystemConfig('login', 'mode');
      if (config === 'single' || config === 'multi' || config === 'limited') {
        return config;
      }
    } catch {}
    return 'multi'; // 默认多点登录
  }

  /**
   * 获取最大会话数（limited模式）
   */
  private async getMaxSessions(): Promise<number> {
    try {
      const config = await this.configService.getSystemConfig('login', 'maxSessions');
      const num = parseInt(config || '5', 10);
      return isNaN(num) ? 5 : num;
    } catch {}
    return 5;
  }

  /**
   * 通过IP获取地理位置
   */
  private async getLocationByIp(ip?: string): Promise<string | null> {
    if (!ip) return null;
    if (ip === '127.0.0.1' || ip === '::1' || ip?.startsWith('192.168.') || ip?.startsWith('10.')) {
      return '本地网络';
    }
    return null;
  }
}
