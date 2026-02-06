import { defineServerModule, AUTH_SERVICE, SESSION_SERVICE, LOGIN_LOG_SERVICE, USER_SERVICE, CONFIG_SERVICE } from '@product/core';
import { AuthServerModule } from './auth.module';

export default defineServerModule({
  name: 'auth',
  module: AuthServerModule,
  prismaSchema: '../prisma/schema.prisma',
  provides: [AUTH_SERVICE, SESSION_SERVICE, LOGIN_LOG_SERVICE],
  requires: [USER_SERVICE, CONFIG_SERVICE],
  dependencies: ['user'],
});

export { AuthServerModule } from './auth.module';
export { AuthService } from './services/auth.service';
export { SessionService } from './services/session.service';
export { LoginLogService } from './services/login-log.service';
export { JwtStrategy } from './jwt.strategy';
