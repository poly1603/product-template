// ===== 模块 =====
export { ServerCommonModule } from './common.module';
export { ProductModuleLoader } from './loader/product-module-loader';

// ===== Prisma =====
export { PrismaService } from './prisma/prisma.service';
export { PrismaModule } from './prisma/prisma.module';

// ===== Redis =====
export { RedisService } from './redis/redis.service';
export { RedisModule } from './redis/redis.module';

// ===== 过滤器 =====
export { GlobalExceptionFilter } from './filters/http-exception.filter';

// ===== 拦截器 =====
export { TransformInterceptor, TimeoutInterceptor } from './interceptors/transform.interceptor';
export type { ApiResponseFormat } from './interceptors/transform.interceptor';

// ===== 日志 =====
export { AppLogger } from './logger/app-logger';
export type { AppLoggerOptions } from './logger/app-logger';

// ===== 中间件 =====
export { RequestLoggerMiddleware, RequestIdMiddleware, sanitizeData } from './middleware/request-logger.middleware';

// ===== 守卫 =====
export { RolesGuard, PermissionsGuard, AdminGuard } from './guards/roles.guard';
export { JwtAuthGuard } from './guards/jwt-auth.guard';

