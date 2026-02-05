import { Body, Controller, Get, Post, Req, UseGuards, Headers, Ip, Delete, Param, Patch, BadRequestException } from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from './jwt-auth.guard';
import { CaptchaService } from './captcha.service';
import { LoginLogService } from './login-log.service';
import { UsersService } from '../users/users.service';
import { CurrentUser } from '../common/decorators/roles.decorator';
import { AuditService, AuditAction, AuditTarget } from '../common/services/audit.service';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly captcha: CaptchaService,
    private readonly loginLog: LoginLogService,
    private readonly users: UsersService,
    private readonly audit: AuditService,
  ) {}

  /**
   * 获取滑块验证码
   */
  @Get('captcha')
  async getCaptcha(@Ip() ip: string) {
    return this.captcha.generateSlider(ip);
  }

  /**
   * 验证滑块
   */
  @Post('captcha/verify')
  async verifyCaptcha(@Body() dto: { token: string; x: number }) {
    const valid = await this.captcha.verifySlider(dto.token, dto.x);
    return { valid };
  }

  /**
   * 登录
   */
  @Post('login')
  async login(
    @Body() dto: LoginDto,
    @Ip() ip: string,
    @Headers('user-agent') userAgent: string
  ) {
    return this.auth.login(dto.email, dto.password, {
      ip,
      userAgent,
      captchaToken: dto.captchaToken,
      captchaX: dto.captchaX
    });
  }

  /**
   * 登出
   */
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('logout')
  async logout(@Req() req: any, @Headers('authorization') auth: string) {
    const token = auth?.replace('Bearer ', '');
    return this.auth.logout(token);
  }

  /**
   * 登出所有设备
   */
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('logout-all')
  async logoutAll(@Req() req: any) {
    return this.auth.logoutAll(req.user.id);
  }

  /**
   * 获取当前用户信息
   */
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('me')
  async me(@Req() req: any) {
    const profile = await this.users.getProfile(req.user.id);
    return profile || req.user;
  }

  /**
   * 获取当前用户的所有会话
   */
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('sessions')
  async getSessions(@Req() req: any) {
    return this.auth.getSessions(req.user.id);
  }

  /**
   * 删除指定会话
   */
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Delete('sessions/:token')
  async revokeSession(@Param('token') token: string) {
    return this.auth.logout(token);
  }

  /**
   * 获取用户登录日志
   */
  @ApiOperation({ summary: '获取登录日志' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('login-logs')
  async getLoginLogs(@Req() req: any) {
    return this.loginLog.getRecentByUser(req.user.id, 20);
  }

  /**
   * 更新个人资料
   */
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
    
    // 记录审计日志
    await this.audit.logUpdate(
      AuditTarget.USER,
      req.user.id,
      { after: dto },
      req.user.id,
      { ip, userAgent }
    );
    
    return result;
  }

  /**
   * 更新头像
   */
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

  /**
   * 修改密码
   */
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
      throw new BadRequestException('请输入旧密码和新密码');
    }
    
    if (dto.newPassword.length < 6) {
      throw new BadRequestException('新密码长度至少为6位');
    }
    
    try {
      const result = await this.users.updatePassword(req.user.id, dto.oldPassword, dto.newPassword);
      
      // 记录审计日志
      await this.audit.log({
        userId: req.user.id,
        action: AuditAction.PASSWORD_CHANGE,
        target: AuditTarget.USER,
        targetId: req.user.id,
        ip,
        userAgent,
      });
      
      return result;
    } catch (error) {
      if (error instanceof Error && error.message === 'Invalid password') {
        throw new BadRequestException('当前密码错误');
      }
      throw error;
    }
  }

  /**
   * 获取账号安全信息
   */
  @ApiOperation({ summary: '获取账号安全信息' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('security')
  async getSecurityInfo(@Req() req: any) {
    const profile = await this.users.getProfile(req.user.id);
    const sessions = await this.auth.getSessions(req.user.id);
    const recentLogs = await this.loginLog.getRecentByUser(req.user.id, 5);
    
    return {
      // 账号绑定状态
      hasEmail: !!profile?.email,
      hasPhone: !!(profile && 'phone' in profile && profile.phone),
      // 登录信息
      lastLoginAt: profile && 'lastLoginAt' in profile ? profile.lastLoginAt : undefined,
      loginCount: profile && 'loginCount' in profile ? profile.loginCount : undefined,
      // 活跃会话数
      activeSessions: sessions.length,
      // 最近登录记录
      recentLogins: recentLogs,
    };
  }
}
