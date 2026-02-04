import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtStrategy } from './jwt.strategy';
import { UsersModule } from '../users/users.module';
import { LoginLogService } from './login-log.service';
import { SessionService } from './session.service';
import { CaptchaService } from './captcha.service';
import { ConfigModule } from '../config/config.module';

@Module({
  imports: [
    UsersModule,
    PassportModule,
    JwtModule.register({}),
    ConfigModule
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    JwtStrategy,
    LoginLogService,
    SessionService,
    CaptchaService
  ],
  exports: [LoginLogService, SessionService, CaptchaService]
})
export class AuthModule {}
