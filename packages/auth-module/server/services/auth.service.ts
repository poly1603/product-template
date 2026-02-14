import { Injectable, Inject, Optional } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { USER_SERVICE, CONFIG_SERVICE, type IUserService, type IConfigService, BusinessException, ErrorCodes } from '@product/core';
import { LoginLogService } from './login-log.service';
import { SessionService } from './session.service';
import { CaptchaService } from '@product/captcha/server';

interface LoginOptions {
  ip?: string;
  realIp?: string;
  forwardedFor?: string;
  localIp?: string;
  userAgent?: string;
  captchaToken?: string;
  captchaX?: number;
  captchaClicks?: Array<{ x: number; y: number }>;
  captchaPath?: Array<{ x: number; y: number }>;
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(USER_SERVICE) private readonly users: IUserService,
    @Optional() @Inject(CONFIG_SERVICE) private readonly config: IConfigService | null,
    private readonly jwt: JwtService,
    private readonly loginLog: LoginLogService,
    private readonly session: SessionService,
    private readonly captcha: CaptchaService,
  ) {}

  /** 验证用户凭据（支持用户名/邮箱/手机号登录） */
  async validateUser(account: string, password: string) {
    const user = await this.users.findByAccount(account);
    if (!user) throw new BusinessException(ErrorCodes.INVALID_CREDENTIALS, 'invalid_credentials');

    if (user.status === 'BANNED') {
      throw new BusinessException(ErrorCodes.ACCOUNT_BANNED, 'account_banned');
    }
    if (user.status === 'INACTIVE') {
      throw new BusinessException(ErrorCodes.ACCOUNT_INACTIVE, 'account_inactive');
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) throw new BusinessException(ErrorCodes.INVALID_CREDENTIALS, 'invalid_credentials');

    return user;
  }

  /** 获取登录配置 */
  async getLoginConfig() {
    if (this.config) {
      return this.config.getLoginConfig();
    }
    // 默认配置（config-module 未安装时的降级）
    return {
      mode: 'multi' as const,
      maxSessions: 5,
      tokenExpiry: 3600,
      refreshExpiry: 604800,
      captchaEnabled: true,
      captchaType: 'slider',
      maxFailures: 5,
      lockDuration: 1800,
    };
  }

  /** 登录 */
  async login(account: string, password: string, options: LoginOptions = {}) {
    const { ip, realIp, forwardedFor, localIp, userAgent, captchaToken, captchaX, captchaClicks, captchaPath } = options;
    const deviceInfo = { ip, realIp, forwardedFor, localIp, userAgent };

    const loginConfig = await this.getLoginConfig();

    // 检查是否需要验证码
    if (loginConfig.captchaEnabled) {
      if (!captchaToken) {
        throw new BusinessException(ErrorCodes.CAPTCHA_REQUIRED, 'captcha_required');
      }

      const isVerified = await this.captcha.isVerified(captchaToken);

      if (!isVerified) {
        await this.loginLog.create({
          email: account,
          status: 'CAPTCHA_FAIL',
          failReason: '验证码未验证或已过期',
          deviceInfo,
        });
        throw new BusinessException(ErrorCodes.CAPTCHA_INVALID, 'captcha_invalid');
      }
    }

    // 检查登录失败次数
    const failCount = await this.loginLog.countRecentFailures(account, 30);
    if (failCount >= loginConfig.maxFailures) {
      await this.loginLog.create({
        email: account,
        status: 'LOCKED',
        failReason: '登录失败次数过多，账号已锁定',
        deviceInfo,
      });
      throw new BusinessException(ErrorCodes.ACCOUNT_LOCKED, 'account_locked');
    }

    // 验证用户
    let user;
    try {
      user = await this.validateUser(account, password);
    } catch (error) {
      await this.loginLog.create({
        email: account,
        status: 'FAILED',
        failReason: error instanceof BusinessException ? error.message : '登录失败',
        deviceInfo,
      });
      throw error;
    }

    // 生成 Token
    const tokenExpiry = loginConfig.tokenExpiry || 3600;
    const refreshExpiry = loginConfig.refreshExpiry || 604800;

    const accessToken = await this.jwt.signAsync(
      { sub: user.id, email: user.email },
      {
        secret: process.env.JWT_ACCESS_SECRET ?? 'dev-access-secret',
        expiresIn: tokenExpiry
      }
    );

    const refreshToken = await this.jwt.signAsync(
      { sub: user.id, email: user.email },
      {
        secret: process.env.JWT_REFRESH_SECRET ?? 'dev-refresh-secret',
        expiresIn: refreshExpiry
      }
    );

    // 创建会话
    const parsed = this.parseUserAgent(userAgent);
    await this.session.create({
      userId: user.id,
      token: accessToken,
      refreshToken,
      device: parsed.device,
      deviceName: `${parsed.browser} on ${parsed.os}`,
      os: parsed.os,
      browser: parsed.browser,
      ip,
      expiresAt: new Date(Date.now() + tokenExpiry * 1000),
    });

    // 记录成功日志
    await this.loginLog.create({
      userId: user.id,
      email: user.email,
      status: 'SUCCESS',
      deviceInfo,
    });

    // 更新用户登录信息
    await this.users.updateLoginInfo(user.id, ip);

    return {
      accessToken,
      refreshToken,
      expiresIn: tokenExpiry,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        avatar: user.avatar,
        role: user.role,
      }
    };
  }

  /** 登出 */
  async logout(token: string) {
    await this.session.revoke(token);
    return { success: true };
  }

  /** 登出所有设备 */
  async logoutAll(userId: string) {
    await this.session.revokeAll(userId);
    return { success: true };
  }

  /** 获取当前用户的所有会话 */
  async getSessions(userId: string) {
    return this.session.getActiveSessions(userId);
  }

  /** 解析 User-Agent */
  private parseUserAgent(userAgent?: string) {
    if (!userAgent) {
      return { device: 'Unknown', os: 'Unknown', browser: 'Unknown' };
    }

    let device = 'PC';
    if (/Mobile|Android|iPhone|iPad/i.test(userAgent)) {
      device = /iPad|Tablet/i.test(userAgent) ? 'Tablet' : 'Mobile';
    }

    let os = 'Unknown';
    if (/Windows/i.test(userAgent)) os = 'Windows';
    else if (/Mac OS X/i.test(userAgent)) os = 'macOS';
    else if (/iPhone|iPad/i.test(userAgent)) os = 'iOS';
    else if (/Android/i.test(userAgent)) os = 'Android';
    else if (/Linux/i.test(userAgent)) os = 'Linux';

    let browser = 'Unknown';
    if (/Edg\//i.test(userAgent)) browser = 'Edge';
    else if (/Chrome/i.test(userAgent)) browser = 'Chrome';
    else if (/Safari/i.test(userAgent)) browser = 'Safari';
    else if (/Firefox/i.test(userAgent)) browser = 'Firefox';

    return { device, os, browser };
  }
}
