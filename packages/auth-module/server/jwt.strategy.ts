import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Request } from 'express';
import { BusinessException, ErrorCodes } from '@product/core';
import { SessionService } from './services/session.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly sessionService: SessionService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_ACCESS_SECRET ?? 'dev-access-secret',
      passReqToCallback: true,
    });
  }

  async validate(req: Request, payload: { sub: string; email: string }) {
    const token = req.headers.authorization?.replace('Bearer ', '');

    if (token) {
      const status = await this.sessionService.validate(token);
      if (status === 'revoked') {
        throw new BusinessException(ErrorCodes.SESSION_REVOKED, '会话已被管理员终止');
      }
      if (status !== 'valid') {
        throw new BusinessException(ErrorCodes.SESSION_EXPIRED, '会话已失效，请重新登录');
      }
    }

    return { id: payload.sub, email: payload.email };
  }
}
