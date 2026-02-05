import { Module, Global, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR, APP_GUARD } from '@nestjs/core';
import { PrismaModule } from '../prisma/prisma.module';
import { GlobalExceptionFilter } from './filters/http-exception.filter';
import { TransformInterceptor, TimeoutInterceptor } from './interceptors/transform.interceptor';
import { RequestLoggerMiddleware, RequestIdMiddleware } from './middleware/request-logger.middleware';
import { RolesGuard } from './guards/roles.guard';
import { AuditService } from './services/audit.service';

/**
 * 公共模块
 * 包含全局过滤器、拦截器、中间件、守卫等
 */
@Global()
@Module({
  imports: [PrismaModule],
  providers: [
    // 全局异常过滤器
    {
      provide: APP_FILTER,
      useClass: GlobalExceptionFilter,
    },
    // 响应转换拦截器
    {
      provide: APP_INTERCEPTOR,
      useClass: TransformInterceptor,
    },
    // 请求耗时拦截器
    {
      provide: APP_INTERCEPTOR,
      useClass: TimeoutInterceptor,
    },
    // 角色守卫（可选，需要时取消注释）
    // {
    //   provide: APP_GUARD,
    //   useClass: RolesGuard,
    // },
    // 审计日志服务
    AuditService,
  ],
  exports: [AuditService],
})
export class CommonModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(RequestIdMiddleware, RequestLoggerMiddleware)
      .forRoutes('*');
  }
}
