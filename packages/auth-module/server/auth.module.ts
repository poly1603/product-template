import { Module, type DynamicModule } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { PrismaModule, PrismaService, ServerCommonModule } from '@product/server-common';
import { AUTH_SERVICE, SESSION_SERVICE, LOGIN_LOG_SERVICE } from '@product/core';
import { CaptchaModule, createPrismaCaptchaStore } from '@product/captcha/server';
import { AuthController } from './auth.controller';
import { AuthService } from './services/auth.service';
import { JwtStrategy } from './jwt.strategy';
import { LoginLogService } from './services/login-log.service';
import { SessionService } from './services/session.service';

@Module({
  imports: [
    ServerCommonModule,
    PassportModule,
    JwtModule.register({}),
    PrismaModule,
    // 验证码模块 - 使用 Prisma 存储
    CaptchaModule.registerAsync({
      imports: [PrismaModule],
      useFactory: (prisma: PrismaService) => ({
        types: ['slider', 'textClick', 'avoid', 'wordGroup', 'iconClick'],
        store: prisma.isConnected ? createPrismaCaptchaStore(prisma) : undefined,
      }),
      inject: [PrismaService],
    }) as DynamicModule,
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    JwtStrategy,
    LoginLogService,
    SessionService,
    // 注册 DI Tokens
    { provide: AUTH_SERVICE, useExisting: AuthService },
    { provide: SESSION_SERVICE, useExisting: SessionService },
    { provide: LOGIN_LOG_SERVICE, useExisting: LoginLogService },
  ],
  exports: [
    AuthService,
    SessionService,
    LoginLogService,
    AUTH_SERVICE,
    SESSION_SERVICE,
    LOGIN_LOG_SERVICE,
  ],
})
export class AuthServerModule {}
