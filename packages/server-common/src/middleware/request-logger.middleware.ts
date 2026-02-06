import { Injectable, NestMiddleware, Logger } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class RequestLoggerMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(req: Request, res: Response, next: NextFunction) {
    const { method, originalUrl, ip } = req;
    const userAgent = req.get('user-agent') || '';
    const startTime = Date.now();
    const userId = (req as any).user?.id || 'anonymous';

    res.on('finish', () => {
      const { statusCode } = res;
      const duration = Date.now() - startTime;
      const contentLength = res.get('content-length') || 0;
      const message = `${method} ${originalUrl} ${statusCode} ${duration}ms ${contentLength}b`;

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
