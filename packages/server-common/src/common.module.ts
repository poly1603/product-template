import { Module, Global, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { PrismaModule } from './prisma/prisma.module';
import { RedisModule } from './redis/redis.module';
import { GlobalExceptionFilter } from './filters/http-exception.filter';
import { TransformInterceptor, TimeoutInterceptor } from './interceptors/transform.interceptor';
import { RequestLoggerMiddleware, RequestIdMiddleware } from './middleware/request-logger.middleware';
import { AuditService } from './services/audit.service';
import { AUDIT_SERVICE } from '@product/core';

/**
 * 服务端公共模块
 *
 * 包含所有后端基础设施：
 * - PrismaModule（数据库）
 * - RedisModule（缓存）
 * - 全局异常过滤器
 * - 响应格式化拦截器
 * - 请求日志中间件
 * - 审计日志服务
 */
@Global()
@Module({
  imports: [PrismaModule, RedisModule],
  providers: [
    { provide: APP_FILTER, useClass: GlobalExceptionFilter },
    { provide: APP_INTERCEPTOR, useClass: TransformInterceptor },
    { provide: APP_INTERCEPTOR, useClass: TimeoutInterceptor },
    AuditService,
    { provide: AUDIT_SERVICE, useExisting: AuditService },
  ],
  exports: [PrismaModule, RedisModule, AuditService, AUDIT_SERVICE],
})
export class ServerCommonModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(RequestIdMiddleware, RequestLoggerMiddleware)
      .forRoutes('*');
  }
}
