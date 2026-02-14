import {
  Body, Controller, Get, Post, Req, UseGuards, Headers, Ip,
  Delete, Param, Patch, Inject, Optional,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '@product/server-common';
import { USER_SERVICE, type IUserService, AUDIT_SERVICE, type IAuditService, CurrentUser, AuditAction, AuditTarget, BusinessException } from '@product/core';
import { CaptchaService } from '@product/captcha/server';
import { AuthService } from './services/auth.service';
import { LoginDto } from './dto/login.dto';
import { LoginLogService } from './services/login-log.service';
import { SessionService } from './services/session.service';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly captcha: CaptchaService,
    private readonly loginLog: LoginLogService,
    private readonly session: SessionService,
    @Inject(USER_SERVICE) private readonly users: IUserService,
    @Optional() @Inject(AUDIT_SERVICE) private readonly audit: IAuditService | null,
  ) {}

  // ==================== 验证码端点 ====================

  @Get('captcha/config')
  async getCaptchaConfig() {
    const config = await this.auth.getLoginConfig();
    return {
      enabled: config.captchaEnabled,
      type: config.captchaType || 'slider',
    };
  }

  @Get('captcha')
  async getCaptcha(@Ip() ip: string) {
    return this.captcha.generateSlider(ip);
  }

  @Post('captcha/verify')
  async verifyCaptcha(@Body() dto: { token: string; x: number }) {
    const result = await this.captcha.verifySlider(dto.token, dto.x);
    return { valid: result.valid };
  }

  @Get('captcha/text-click')
  async getTextClickCaptcha(@Ip() ip: string) {
    return this.captcha.generateTextClick(ip);
  }

  @Post('captcha/text-click/verify')
  async verifyTextClickCaptcha(@Body() dto: { token: string; clicks: Array<{ x: number; y: number }> }) {
    const result = await this.captcha.verifyTextClick(dto.token, dto.clicks);
    return { valid: result.valid };
  }

  @Get('captcha/avoid')
  async getAvoidCaptcha(@Ip() ip: string) {
    return this.captcha.generateAvoid(ip);
  }

  @Post('captcha/avoid/verify')
  async verifyAvoidCaptcha(@Body() dto: { token: string; path: Array<{ x: number; y: number }> }) {
    const result = await this.captcha.verifyAvoid(dto.token, dto.path);
    return { valid: result.valid };
  }

  @Get('captcha/word-group')
  async getWordGroupCaptcha(@Ip() ip: string) {
    return this.captcha.generateWordGroup(ip);
  }

  @Post('captcha/word-group/verify')
  async verifyWordGroupCaptcha(@Body() dto: { token: string; clicks: Array<{ x: number; y: number }> }) {
    const result = await this.captcha.verifyWordGroup(dto.token, dto.clicks);
    return { valid: result.valid };
  }

  @Get('captcha/icon-click')
  async getIconClickCaptcha(@Ip() ip: string) {
    return this.captcha.generateIconClick(ip);
  }

  @Post('captcha/icon-click/verify')
  async verifyIconClickCaptcha(@Body() dto: { token: string; clicks: Array<{ x: number; y: number }> }) {
    const result = await this.captcha.verifyIconClick(dto.token, dto.clicks);
    return { valid: result.valid };
  }

  // ==================== 登录/登出 ====================

  @Post('login')
  async login(
    @Body() dto: LoginDto,
    @Ip() ip: string,
    @Headers('user-agent') userAgent: string,
    @Headers('x-real-ip') realIp: string,
    @Headers('x-forwarded-for') forwardedFor: string,
    @Headers('x-local-ip') localIp: string,
  ) {
    return this.auth.login(dto.account, dto.password, {
      ip,
      realIp,
      forwardedFor,
      localIp,
      userAgent,
      captchaToken: dto.captchaToken,
      captchaX: dto.captchaX,
      captchaClicks: dto.captchaClicks,
      captchaPath: dto.captchaPath,
    });
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('logout')
  async logout(@Req() req: any, @Headers('authorization') auth: string) {
    const token = auth?.replace('Bearer ', '');
    return this.auth.logout(token);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('logout-all')
  async logoutAll(@Req() req: any) {
    return this.auth.logoutAll(req.user.id);
  }

  // ==================== 用户信息 ====================

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('me')
  async me(@Req() req: any) {
    const profile = await this.users.getProfile(req.user.id);
    return profile || req.user;
  }

  /** 获取用户个人资料（admin-common fetchCurrentUser 调用） */
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('profile')
  async getProfile(@Req() req: any) {
    const profile = await this.users.getProfile(req.user.id);
    return profile || req.user;
  }

  @ApiOperation({ summary: '更新个人资料' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Patch('profile')
  async updateProfile(
    @Req() req: any,
    @Body() dto: {
      name?: string;
      phone?: string;
      gender?: 'MALE' | 'FEMALE' | 'UNKNOWN';
      birthday?: string;
      bio?: string;
    },
    @Ip() ip: string,
    @Headers('user-agent') userAgent: string
  ) {
    const data: any = { ...dto };
    if (dto.birthday) {
      data.birthday = new Date(dto.birthday);
    }

    const result = await this.users.updateProfile(req.user.id, data);

    if (this.audit) {
      await this.audit.logUpdate(
        AuditTarget.USER,
        req.user.id,
        { after: dto },
        req.user.id,
        { ip, userAgent }
      );
    }

    return result;
  }

  @ApiOperation({ summary: '更新头像' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Patch('avatar')
  async updateAvatar(
    @Req() req: any,
    @Body() dto: { avatar: string }
  ) {
    return this.users.updateProfile(req.user.id, { avatar: dto.avatar });
  }

  @ApiOperation({ summary: '修改密码' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('change-password')
  async changePassword(
    @Req() req: any,
    @Body() dto: { oldPassword: string; newPassword: string },
    @Ip() ip: string,
    @Headers('user-agent') userAgent: string
  ) {
    if (!dto.oldPassword || !dto.newPassword) {
      throw BusinessException.badRequest('请输入旧密码和新密码');
    }

    if (dto.newPassword.length < 6) {
      throw BusinessException.badRequest('新密码长度至少为6位');
    }

    try {
      const result = await this.users.updatePassword(req.user.id, dto.oldPassword, dto.newPassword);

      if (this.audit) {
        await this.audit.log({
          userId: req.user.id,
          action: AuditAction.PASSWORD_CHANGE,
          target: AuditTarget.USER,
          targetId: req.user.id,
          ip,
          userAgent,
        });
      }

      return result;
    } catch (error) {
      if (error instanceof Error && error.message === 'Invalid password') {
        throw BusinessException.badRequest('当前密码错误');
      }
      throw error;
    }
  }

  // ==================== 会话管理 ====================

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('sessions')
  async getSessions(@Req() req: any) {
    return this.auth.getSessions(req.user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Delete('sessions/:token')
  async revokeSession(@Param('token') token: string) {
    return this.auth.logout(token);
  }

  /** 管理员：获取所有会话 */
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('sessions/all')
  async getAllSessions(
    @Req() req: any,
    @Headers('authorization') auth: string,
  ) {
    const currentToken = auth?.replace('Bearer ', '');
    const query = req.query || {};
    return this.session.getAllSessions({
      page: query.page ? parseInt(query.page, 10) : 1,
      pageSize: query.pageSize ? parseInt(query.pageSize, 10) : 20,
      search: query.search,
      currentToken,
    });
  }

  /** 管理员：获取会话统计 */
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('sessions/stats')
  async getSessionStats() {
    return this.session.getStats();
  }

  /** 管理员：踢出指定会话（不能踢自己） */
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Delete('sessions/admin/:id')
  async adminRevokeSession(
    @Param('id') id: string,
    @Headers('authorization') auth: string,
  ) {
    const currentToken = auth?.replace('Bearer ', '');
    // 查找目标会话，检查是否为当前会话
    const target = await this.session.findById(id);
    if (target && target.token === currentToken) {
      throw BusinessException.badRequest('不能踢出当前登录的会话');
    }
    return this.session.revokeById(id);
  }

  // ==================== 登录日志 ====================

  @ApiOperation({ summary: '获取登录日志' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('login-logs')
  async getLoginLogs(@Req() req: any) {
    return this.loginLog.getRecentByUser(req.user.id, 20);
  }

  /** 管理员：获取所有登录日志 */
  @ApiOperation({ summary: '获取所有登录日志' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('login-logs/all')
  async getAllLoginLogs(@Req() req: any) {
    const query = req.query || {};
    return this.loginLog.findAll({
      email: query.email,
      status: query.status,
      startDate: query.startDate ? new Date(query.startDate) : undefined,
      endDate: query.endDate ? new Date(query.endDate) : undefined,
      page: query.page ? parseInt(query.page, 10) : 1,
      pageSize: query.pageSize ? parseInt(query.pageSize, 10) : 20,
    });
  }

  // ==================== 安全信息 ====================

  @ApiOperation({ summary: '获取账号安全信息' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('security')
  async getSecurityInfo(@Req() req: any) {
    const profile = await this.users.getProfile(req.user.id);
    const sessions = await this.auth.getSessions(req.user.id);
    const recentLogs = await this.loginLog.getRecentByUser(req.user.id, 5);

    return {
      hasEmail: !!profile?.email,
      hasPhone: !!(profile && 'phone' in profile && profile.phone),
      lastLoginAt: profile && 'lastLoginAt' in profile ? profile.lastLoginAt : undefined,
      loginCount: profile && 'loginCount' in profile ? profile.loginCount : undefined,
      activeSessions: sessions.length,
      recentLogins: recentLogs,
    };
  }
}
