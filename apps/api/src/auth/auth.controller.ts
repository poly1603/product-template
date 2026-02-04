import { Body, Controller, Get, Post, Req, UseGuards, Headers, Ip, Delete, Param } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from './jwt-auth.guard';
import { CaptchaService } from './captcha.service';
import { LoginLogService } from './login-log.service';
import { UsersService } from '../users/users.service';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly captcha: CaptchaService,
    private readonly loginLog: LoginLogService,
    private readonly users: UsersService,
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
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('login-logs')
  async getLoginLogs(@Req() req: any) {
    return this.loginLog.getRecentByUser(req.user.id, 20);
  }
}
