import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '@product/server-common';

interface DeviceInfo {
  ip?: string;
  realIp?: string;
  forwardedFor?: string;
  localIp?: string;
  userAgent?: string;
}

interface CreateLoginLogDto {
  userId?: string;
  email: string;
  loginType?: 'PASSWORD' | 'SMS' | 'EMAIL' | 'WECHAT' | 'SSO';
  status: 'SUCCESS' | 'FAILED' | 'LOCKED' | 'CAPTCHA_FAIL';
  failReason?: string;
  deviceInfo?: DeviceInfo;
}

interface IpLocation {
  location: string;
  country?: string;
  province?: string;
  city?: string;
  isp?: string;
}

interface ParsedDevice {
  device: string;
  deviceModel: string | null;
  os: string;
  osVersion: string | null;
  browser: string;
  browserVersion: string | null;
  engine: string | null;
}

@Injectable()
export class LoginLogService {
  private readonly logger = new Logger(LoginLogService.name);

  constructor(private readonly prisma: PrismaService) {}

  /** 记录登录日志 */
  async create(dto: CreateLoginLogDto) {
    if (!this.prisma.isConnected) return null;

    const { deviceInfo = {}, ...rest } = dto;
    const parsed = this.parseUserAgent(deviceInfo.userAgent);
    const realIp = this.extractRealIp(deviceInfo);
    const ipInfo = await this.getIpLocation(realIp || deviceInfo.ip);

    return this.prisma.loginLog.create({
      data: {
        ...rest,
        ip: deviceInfo.ip,
        realIp: realIp,
        forwardedIp: deviceInfo.forwardedFor,
        localIp: deviceInfo.localIp,
        location: ipInfo?.location,
        country: ipInfo?.country,
        province: ipInfo?.province,
        city: ipInfo?.city,
        isp: ipInfo?.isp,
        device: parsed.device,
        deviceModel: parsed.deviceModel,
        os: parsed.os,
        osVersion: parsed.osVersion,
        browser: parsed.browser,
        browserVersion: parsed.browserVersion,
        engine: parsed.engine,
        userAgent: deviceInfo.userAgent,
      },
    });
  }

  /** 提取真实外网 IP */
  private extractRealIp(deviceInfo: DeviceInfo): string | undefined {
    if (deviceInfo.realIp && !this.isPrivateIp(deviceInfo.realIp)) {
      return deviceInfo.realIp;
    }
    if (deviceInfo.forwardedFor) {
      const ips = deviceInfo.forwardedFor.split(',').map(ip => ip.trim());
      for (const ip of ips) {
        if (ip && !this.isPrivateIp(ip)) {
          return ip;
        }
      }
    }
    if (deviceInfo.ip && !this.isPrivateIp(deviceInfo.ip)) {
      return deviceInfo.ip;
    }
    return undefined;
  }

  /** 判断是否为内网 IP */
  private isPrivateIp(ip: string): boolean {
    if (!ip) return true;
    if (ip === '127.0.0.1' || ip === '::1' || ip === 'localhost') return true;
    if (ip.startsWith('192.168.')) return true;
    if (ip.startsWith('10.')) return true;
    if (ip.startsWith('172.')) {
      const second = parseInt(ip.split('.')[1], 10);
      if (second >= 16 && second <= 31) return true;
    }
    if (ip.startsWith('169.254.')) return true;
    if (ip.startsWith('fc') || ip.startsWith('fd')) return true;
    if (ip.startsWith('fe80:')) return true;
    return false;
  }

  /** 查询登录日志 */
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

  /** 获取用户最近的登录记录 */
  async getRecentByUser(userId: string, limit = 10) {
    if (!this.prisma.isConnected) return [];

    return this.prisma.loginLog.findMany({
      where: { userId, status: 'SUCCESS' },
      orderBy: { loginAt: 'desc' },
      take: limit,
    });
  }

  /** 统计登录失败次数（用于账号锁定） */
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

  /** 解析 User-Agent（详细版） */
  private parseUserAgent(userAgent?: string): ParsedDevice {
    const result: ParsedDevice = {
      device: 'Unknown',
      deviceModel: null,
      os: 'Unknown',
      osVersion: null,
      browser: 'Unknown',
      browserVersion: null,
      engine: null,
    };

    if (!userAgent) return result;

    // ========== 设备类型和型号 ==========
    if (/iPad/i.test(userAgent)) {
      result.device = 'Tablet';
      result.deviceModel = 'iPad';
    } else if (/iPhone/i.test(userAgent)) {
      result.device = 'Mobile';
      const match = userAgent.match(/iPhone\s?(\d+)?,(\d+)?/i);
      result.deviceModel = match ? `iPhone ${match[1] || ''}`.trim() : 'iPhone';
    } else if (/Android/i.test(userAgent)) {
      result.device = /Tablet|Pad/i.test(userAgent) ? 'Tablet' : 'Mobile';
      const buildMatch = userAgent.match(/;\s*([^;]+?)\s*Build\//i);
      if (buildMatch) {
        result.deviceModel = buildMatch[1].replace(/Android[^;]*/i, '').trim() || null;
      }
    } else if (/Windows Phone/i.test(userAgent)) {
      result.device = 'Mobile';
      result.deviceModel = 'Windows Phone';
    } else if (/Macintosh/i.test(userAgent)) {
      result.device = 'PC';
      result.deviceModel = 'Mac';
    } else if (/Windows/i.test(userAgent)) {
      result.device = 'PC';
      result.deviceModel = 'Windows PC';
    } else if (/Linux/i.test(userAgent)) {
      result.device = 'PC';
      result.deviceModel = 'Linux PC';
    }

    // ========== 操作系统 ==========
    if (/Windows NT 10\.0/i.test(userAgent)) {
      result.os = 'Windows';
      const buildMatch = userAgent.match(/Windows NT 10\.0.*Build\/(\d+)/i);
      const hasWin11Hint = /Windows 11/i.test(userAgent);
      if (buildMatch && parseInt(buildMatch[1]) >= 22000) {
        result.osVersion = '11';
      } else if (hasWin11Hint) {
        result.osVersion = '11';
      } else {
        result.osVersion = '10/11';
      }
    } else if (/Windows NT 6\.3/i.test(userAgent)) {
      result.os = 'Windows'; result.osVersion = '8.1';
    } else if (/Windows NT 6\.2/i.test(userAgent)) {
      result.os = 'Windows'; result.osVersion = '8';
    } else if (/Windows NT 6\.1/i.test(userAgent)) {
      result.os = 'Windows'; result.osVersion = '7';
    } else if (/Mac OS X ([\d_\.]+)/i.test(userAgent)) {
      const match = userAgent.match(/Mac OS X ([\d_\.]+)/i);
      result.os = 'macOS';
      result.osVersion = match?.[1]?.replace(/_/g, '.') || null;
    } else if (/iPhone OS ([\d_]+)/i.test(userAgent)) {
      const match = userAgent.match(/iPhone OS ([\d_]+)/i);
      result.os = 'iOS';
      result.osVersion = match?.[1]?.replace(/_/g, '.') || null;
    } else if (/iPad.*OS ([\d_]+)/i.test(userAgent)) {
      const match = userAgent.match(/OS ([\d_]+)/i);
      result.os = 'iPadOS';
      result.osVersion = match?.[1]?.replace(/_/g, '.') || null;
    } else if (/Android ([\d\.]+)/i.test(userAgent)) {
      const match = userAgent.match(/Android ([\d\.]+)/i);
      result.os = 'Android';
      result.osVersion = match?.[1] || null;
    } else if (/Ubuntu/i.test(userAgent)) {
      result.os = 'Ubuntu';
    } else if (/Linux/i.test(userAgent)) {
      result.os = 'Linux';
    } else if (/CrOS/i.test(userAgent)) {
      result.os = 'Chrome OS';
    }

    // ========== 浏览器 ==========
    if (/Edg\/([\d\.]+)/i.test(userAgent)) {
      const match = userAgent.match(/Edg\/([\d\.]+)/i);
      result.browser = 'Edge'; result.browserVersion = match?.[1] || null; result.engine = 'Blink';
    } else if (/OPR\/([\d\.]+)/i.test(userAgent)) {
      const match = userAgent.match(/OPR\/([\d\.]+)/i);
      result.browser = 'Opera'; result.browserVersion = match?.[1] || null; result.engine = 'Blink';
    } else if (/Vivaldi\/([\d\.]+)/i.test(userAgent)) {
      const match = userAgent.match(/Vivaldi\/([\d\.]+)/i);
      result.browser = 'Vivaldi'; result.browserVersion = match?.[1] || null; result.engine = 'Blink';
    } else if (/YaBrowser\/([\d\.]+)/i.test(userAgent)) {
      const match = userAgent.match(/YaBrowser\/([\d\.]+)/i);
      result.browser = 'Yandex'; result.browserVersion = match?.[1] || null; result.engine = 'Blink';
    } else if (/SamsungBrowser\/([\d\.]+)/i.test(userAgent)) {
      const match = userAgent.match(/SamsungBrowser\/([\d\.]+)/i);
      result.browser = 'Samsung Internet'; result.browserVersion = match?.[1] || null; result.engine = 'Blink';
    } else if (/MicroMessenger\/([\d\.]+)/i.test(userAgent)) {
      const match = userAgent.match(/MicroMessenger\/([\d\.]+)/i);
      result.browser = '微信'; result.browserVersion = match?.[1] || null;
    } else if (/QQBrowser\/([\d\.]+)/i.test(userAgent)) {
      const match = userAgent.match(/QQBrowser\/([\d\.]+)/i);
      result.browser = 'QQ浏览器'; result.browserVersion = match?.[1] || null;
    } else if (/UCBrowser\/([\d\.]+)/i.test(userAgent)) {
      const match = userAgent.match(/UCBrowser\/([\d\.]+)/i);
      result.browser = 'UC浏览器'; result.browserVersion = match?.[1] || null;
    } else if (/Firefox\/([\d\.]+)/i.test(userAgent)) {
      const match = userAgent.match(/Firefox\/([\d\.]+)/i);
      result.browser = 'Firefox'; result.browserVersion = match?.[1] || null; result.engine = 'Gecko';
    } else if (/Chrome\/([\d\.]+)/i.test(userAgent) && !/Chromium/i.test(userAgent)) {
      const match = userAgent.match(/Chrome\/([\d\.]+)/i);
      result.browser = 'Chrome'; result.browserVersion = match?.[1] || null; result.engine = 'Blink';
    } else if (/Chromium\/([\d\.]+)/i.test(userAgent)) {
      const match = userAgent.match(/Chromium\/([\d\.]+)/i);
      result.browser = 'Chromium'; result.browserVersion = match?.[1] || null; result.engine = 'Blink';
    } else if (/Safari\/([\d\.]+)/i.test(userAgent) && /Version\/([\d\.]+)/i.test(userAgent)) {
      const match = userAgent.match(/Version\/([\d\.]+)/i);
      result.browser = 'Safari'; result.browserVersion = match?.[1] || null; result.engine = 'WebKit';
    } else if (/MSIE ([\d\.]+)/i.test(userAgent)) {
      const match = userAgent.match(/MSIE ([\d\.]+)/i);
      result.browser = 'IE'; result.browserVersion = match?.[1] || null; result.engine = 'Trident';
    } else if (/Trident.*rv:([\d\.]+)/i.test(userAgent)) {
      const match = userAgent.match(/rv:([\d\.]+)/i);
      result.browser = 'IE'; result.browserVersion = match?.[1] || null; result.engine = 'Trident';
    }

    return result;
  }

  /** 通过 IP 获取地理位置 */
  private async getIpLocation(ip?: string): Promise<IpLocation | null> {
    if (!ip) return null;
    if (this.isPrivateIp(ip)) {
      return { location: '本地网络' };
    }

    try {
      const result = await this.queryIpApi(ip);
      if (result) return result;
    } catch (e) {
      this.logger.debug(`ip-api.com 查询失败: ${e}`);
    }

    try {
      const result = await this.queryIpWhois(ip);
      if (result) return result;
    } catch (e) {
      this.logger.debug(`ipwho.is 查询失败: ${e}`);
    }

    return null;
  }

  private async queryIpApi(ip: string): Promise<IpLocation | null> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);

    try {
      const res = await fetch(
        `http://ip-api.com/json/${ip}?fields=status,country,regionName,city,isp&lang=zh-CN`,
        { signal: controller.signal }
      );
      clearTimeout(timeout);

      if (!res.ok) return null;

      const data = await res.json() as {
        status: string;
        country?: string;
        regionName?: string;
        city?: string;
        isp?: string;
      };

      if (data.status !== 'success') return null;

      const parts = [data.country, data.regionName, data.city].filter(Boolean);
      return {
        location: parts.join(' ') || '未知',
        country: data.country,
        province: data.regionName,
        city: data.city,
        isp: data.isp,
      };
    } catch {
      clearTimeout(timeout);
      return null;
    }
  }

  private async queryIpWhois(ip: string): Promise<IpLocation | null> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);

    try {
      const res = await fetch(
        `https://ipwho.is/${ip}`,
        { signal: controller.signal }
      );
      clearTimeout(timeout);

      if (!res.ok) return null;

      const data = await res.json() as {
        success: boolean;
        country?: string;
        region?: string;
        city?: string;
        connection?: { isp?: string };
      };

      if (!data.success) return null;

      const parts = [data.country, data.region, data.city].filter(Boolean);
      return {
        location: parts.join(' ') || '未知',
        country: data.country,
        province: data.region,
        city: data.city,
        isp: data.connection?.isp,
      };
    } catch {
      clearTimeout(timeout);
      return null;
    }
  }
}
