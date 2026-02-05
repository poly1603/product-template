import { Injectable, NestMiddleware, Logger } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

/**
 * 请求日志中间件
 * 记录所有 HTTP 请求的详细信息
 */
@Injectable()
export class RequestLoggerMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(req: Request, res: Response, next: NextFunction) {
    const { method, originalUrl, ip } = req;
    const userAgent = req.get('user-agent') || '';
    const startTime = Date.now();

    // 获取用户 ID（如果已认证）
    const userId = (req as any).user?.id || 'anonymous';

    // 响应完成时记录
    res.on('finish', () => {
      const { statusCode } = res;
      const duration = Date.now() - startTime;
      const contentLength = res.get('content-length') || 0;

      // 构建日志消息
      const message = `${method} ${originalUrl} ${statusCode} ${duration}ms ${contentLength}b`;

      // 根据状态码使用不同的日志级别
      if (statusCode >= 500) {
        this.logger.error(`${message} - ${ip} - ${userId}`, userAgent);
      } else if (statusCode >= 400) {
        this.logger.warn(`${message} - ${ip} - ${userId}`);
      } else {
        this.logger.log(`${message} - ${ip} - ${userId}`);
      }
    });

    next();
  }
}

/**
 * 请求 ID 中间件
 * 为每个请求生成唯一 ID，方便日志追踪
 */
@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const requestId = req.get('x-request-id') || this.generateId();
    
    // 设置请求 ID 到请求对象和响应头
    (req as any).requestId = requestId;
    res.setHeader('X-Request-Id', requestId);

    next();
  }

  private generateId(): string {
    return `${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 9)}`;
  }
}

/**
 * 敏感信息过滤
 * 用于日志输出时过滤敏感字段
 */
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
