import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

interface DeviceInfo {
  ip?: string;
  userAgent?: string;
  device?: string;
  os?: string;
  browser?: string;
}

interface CreateLoginLogDto {
  userId?: string;
  email: string;
  loginType?: 'PASSWORD' | 'SMS' | 'EMAIL' | 'WECHAT' | 'SSO';
  status: 'SUCCESS' | 'FAILED' | 'LOCKED' | 'CAPTCHA_FAIL';
  failReason?: string;
  deviceInfo?: DeviceInfo;
}

@Injectable()
export class LoginLogService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * 记录登录日志
   */
  async create(dto: CreateLoginLogDto) {
    if (!this.prisma.isConnected) return null;

    const { deviceInfo = {}, ...rest } = dto;
    const parsed = this.parseUserAgent(deviceInfo.userAgent);

    return this.prisma.loginLog.create({
      data: {
        ...rest,
        ip: deviceInfo.ip,
        userAgent: deviceInfo.userAgent,
        device: parsed.device,
        os: parsed.os,
        browser: parsed.browser,
        location: await this.getLocationByIp(deviceInfo.ip),
      },
    });
  }

  /**
   * 查询登录日志
   */
  async findAll(params: {
    userId?: string;
    email?: string;
    status?: string;
    startDate?: Date;
    endDate?: Date;
    page?: number;
    pageSize?: number;
  }) {
    if (!this.prisma.isConnected) {
      return { items: [], total: 0 };
    }

    const { page = 1, pageSize = 20, ...filters } = params;
    const where: any = {};

    if (filters.userId) where.userId = filters.userId;
    if (filters.email) where.email = { contains: filters.email };
    if (filters.status) where.status = filters.status;
    if (filters.startDate || filters.endDate) {
      where.loginAt = {};
      if (filters.startDate) where.loginAt.gte = filters.startDate;
      if (filters.endDate) where.loginAt.lte = filters.endDate;
    }

    const [items, total] = await Promise.all([
      this.prisma.loginLog.findMany({
        where,
        include: {
          user: {
            select: { id: true, email: true, name: true, avatar: true },
          },
        },
        orderBy: { loginAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.loginLog.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  /**
   * 获取用户最近的登录记录
   */
  async getRecentByUser(userId: string, limit = 10) {
    if (!this.prisma.isConnected) return [];

    return this.prisma.loginLog.findMany({
      where: { userId, status: 'SUCCESS' },
      orderBy: { loginAt: 'desc' },
      take: limit,
    });
  }

  /**
   * 统计登录失败次数（用于账号锁定）
   */
  async countRecentFailures(email: string, minutes = 30): Promise<number> {
    if (!this.prisma.isConnected) return 0;

    const since = new Date(Date.now() - minutes * 60 * 1000);
    return this.prisma.loginLog.count({
      where: {
        email,
        status: 'FAILED',
        loginAt: { gte: since },
      },
    });
  }

  /**
   * 解析 User-Agent
   */
  private parseUserAgent(userAgent?: string): {
    device: string;
    os: string;
    browser: string;
  } {
    if (!userAgent) {
      return { device: 'Unknown', os: 'Unknown', browser: 'Unknown' };
    }

    // 设备类型
    let device = 'PC';
    if (/Mobile|Android|iPhone|iPad/i.test(userAgent)) {
      device = /iPad|Tablet/i.test(userAgent) ? 'Tablet' : 'Mobile';
    }

    // 操作系统
    let os = 'Unknown';
    if (/Windows NT 10/i.test(userAgent)) os = 'Windows 10/11';
    else if (/Windows NT 6.3/i.test(userAgent)) os = 'Windows 8.1';
    else if (/Windows NT 6.1/i.test(userAgent)) os = 'Windows 7';
    else if (/Mac OS X (\d+[._]\d+)/i.test(userAgent)) {
      const match = userAgent.match(/Mac OS X (\d+[._]\d+)/i);
      os = `macOS ${match?.[1]?.replace('_', '.')}`;
    }
    else if (/iPhone OS (\d+)/i.test(userAgent)) {
      const match = userAgent.match(/iPhone OS (\d+)/i);
      os = `iOS ${match?.[1]}`;
    }
    else if (/Android (\d+)/i.test(userAgent)) {
      const match = userAgent.match(/Android (\d+)/i);
      os = `Android ${match?.[1]}`;
    }
    else if (/Linux/i.test(userAgent)) os = 'Linux';

    // 浏览器
    let browser = 'Unknown';
    if (/Edg\/(\d+)/i.test(userAgent)) {
      const match = userAgent.match(/Edg\/(\d+)/i);
      browser = `Edge ${match?.[1]}`;
    }
    else if (/Chrome\/(\d+)/i.test(userAgent) && !/Edg/i.test(userAgent)) {
      const match = userAgent.match(/Chrome\/(\d+)/i);
      browser = `Chrome ${match?.[1]}`;
    }
    else if (/Safari\/(\d+)/i.test(userAgent) && !/Chrome/i.test(userAgent)) {
      const match = userAgent.match(/Version\/(\d+)/i);
      browser = `Safari ${match?.[1] || ''}`;
    }
    else if (/Firefox\/(\d+)/i.test(userAgent)) {
      const match = userAgent.match(/Firefox\/(\d+)/i);
      browser = `Firefox ${match?.[1]}`;
    }

    return { device, os, browser };
  }

  /**
   * 通过IP获取地理位置（简化版，实际应调用IP库）
   */
  private async getLocationByIp(ip?: string): Promise<string | null> {
    if (!ip) return null;
    
    // 本地IP
    if (ip === '127.0.0.1' || ip === '::1' || ip?.startsWith('192.168.') || ip?.startsWith('10.')) {
      return '本地网络';
    }
    
    // TODO: 实际项目中可接入 IP 地址库（如 ip2region、GeoIP 等）
    return null;
  }
}
