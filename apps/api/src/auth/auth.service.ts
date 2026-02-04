import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { UsersService } from '../users/users.service';
import { LoginLogService } from './login-log.service';
import { SessionService } from './session.service';
import { CaptchaService } from './captcha.service';
import { ConfigService } from '../config/config.service';

interface LoginOptions {
  ip?: string;
  userAgent?: string;
  captchaToken?: string;
  captchaX?: number;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    private readonly loginLog: LoginLogService,
    private readonly session: SessionService,
    private readonly captcha: CaptchaService,
    private readonly config: ConfigService,
  ) {}

  /**
   * 验证用户凭据
   */
  async validateUser(email: string, password: string) {
    const user = await this.users.findByEmail(email);
    if (!user) throw new UnauthorizedException('invalid_credentials');

    // 检查用户状态
    if (user.status === 'BANNED') {
      throw new UnauthorizedException('account_banned');
    }
    if (user.status === 'INACTIVE') {
      throw new UnauthorizedException('account_inactive');
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) throw new UnauthorizedException('invalid_credentials');

    return user;
  }

  /**
   * 登录
   */
  async login(email: string, password: string, options: LoginOptions = {}) {
    const { ip, userAgent, captchaToken, captchaX } = options;
    const deviceInfo = { ip, userAgent };

    // 获取登录配置
    const loginConfig = await this.config.getLoginConfig();

    // 检查是否需要验证码
    if (loginConfig.captchaEnabled) {
      if (!captchaToken) {
        throw new BadRequestException('captcha_required');
      }
      const isValid = await this.captcha.verifySlider(captchaToken, captchaX ?? 0);
      if (!isValid) {
        await this.loginLog.create({
          email,
          status: 'CAPTCHA_FAIL',
          failReason: '验证码错误',
          deviceInfo,
        });
        throw new BadRequestException('captcha_invalid');
      }
    }

    // 检查登录失败次数
    const failCount = await this.loginLog.countRecentFailures(email, 30);
    if (failCount >= loginConfig.maxFailures) {
      await this.loginLog.create({
        email,
        status: 'LOCKED',
        failReason: '登录失败次数过多，账号已锁定',
        deviceInfo,
      });
      throw new UnauthorizedException('account_locked');
    }

    // 验证用户
    let user;
    try {
      user = await this.validateUser(email, password);
    } catch (error) {
      // 记录失败日志
      await this.loginLog.create({
        email,
        status: 'FAILED',
        failReason: error instanceof UnauthorizedException ? error.message : '登录失败',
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
      email,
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

  /**
   * 登出
   */
  async logout(token: string) {
    await this.session.revoke(token);
    return { success: true };
  }

  /**
   * 登出所有设备
   */
  async logoutAll(userId: string) {
    await this.session.revokeAll(userId);
    return { success: true };
  }

  /**获取当前用户的所有会话 */
  async getSessions(userId: string) {
    return this.session.getActiveSessions(userId);
  }

  /**
   * 解析 User-Agent
   */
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
