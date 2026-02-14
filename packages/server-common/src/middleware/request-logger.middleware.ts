import { Injectable, NestMiddleware, Logger, Inject, Optional } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { SYSTEM_LOG_SERVICE, type ISystemLogService } from '@product/core';

/** 慢请求阈值 (ms) */
const SLOW_THRESHOLD = Number(process.env.LOG_SLOW_THRESHOLD ?? 3000);

@Injectable()
export class RequestLoggerMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  constructor(
    @Optional() @Inject(SYSTEM_LOG_SERVICE) private readonly systemLog: ISystemLogService | null,
  ) {}

  use(req: Request, res: Response, next: NextFunction) {
    const { method, originalUrl, ip } = req;
    const startTime = Date.now();
    const requestId = (req as any).requestId || '-';

    res.on('finish', () => {
      // 跳过健康检查等噪音路由
      if (originalUrl === '/health' || originalUrl === '/favicon.ico') return;

      const { statusCode } = res;
      const duration = Date.now() - startTime;
      const size = res.get('content-length') || 0;
      const userId = (req as any).user?.id;
      const userAgent = req.get('user-agent');

      const parts = [
        method,
        originalUrl,
        String(statusCode),
        `${duration}ms`,
        `${size}b`,
      ];
      if (userId) parts.push(`uid:${userId}`);
      parts.push(ip || '-');
      parts.push(`rid:${requestId}`);

      const message = parts.join(' ');

      // 控制台日志
      if (statusCode >= 500) {
        this.logger.error(message);
      } else if (statusCode >= 400) {
        this.logger.warn(message);
      } else if (duration >= SLOW_THRESHOLD) {
        this.logger.warn(`[SLOW] ${message}`);
      } else {
        this.logger.log(message);
      }

      // 持久化到数据库
      if (this.systemLog) {
        const level = statusCode >= 500 ? 'ERROR' as const
          : statusCode >= 400 ? 'WARN' as const
          : duration >= SLOW_THRESHOLD ? 'WARN' as const
          : 'INFO' as const;

        this.systemLog.write({
          level,
          category: 'HTTP',
          message: `${method} ${originalUrl} ${statusCode} ${duration}ms`,
          method,
          url: originalUrl,
          statusCode,
          duration,
          ip: ip || undefined,
          userId,
          requestId: requestId !== '-' ? requestId : undefined,
          userAgent,
        });
      }
    });

    next();
  }
}

@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const requestId = req.get('x-request-id') || this.generateId();
    (req as any).requestId = requestId;
    res.setHeader('X-Request-Id', requestId);
    next();
  }

  private generateId(): string {
    return `${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 9)}`;
  }
}

export function sanitizeData(data: any): any {
  if (!data || typeof data !== 'object') return data;
  const sensitiveFields = ['password', 'passwordHash', 'token', 'accessToken', 'refreshToken', 'secret', 'apiKey'];
  const sanitized = { ...data };
  for (const field of sensitiveFields) {
    if (field in sanitized) {
      sanitized[field] = '[REDACTED]';
    }
  }
  return sanitized;
}
