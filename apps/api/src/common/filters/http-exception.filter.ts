import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { ErrorCodes, getErrorMessage } from '../constants/error-codes';
import { BusinessException } from '../dto/response.dto';

/**
 * Prisma 错误码映射
 */
const PrismaErrorMap: Record<string, { code: number; message: string }> = {
  P2002: { code: ErrorCodes.RESOURCE_ALREADY_EXISTS, message: '数据已存在' },
  P2003: { code: ErrorCodes.DATA_INTEGRITY_ERROR, message: '关联数据不存在' },
  P2025: { code: ErrorCodes.RESOURCE_NOT_FOUND, message: '记录不存在' },
};

/**
 * 全局异常过滤器
 * 统一处理所有异常，返回标准格式的响应
 */
@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('ExceptionFilter');

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let code: number = ErrorCodes.INTERNAL_ERROR;
    let message = '服务器内部错误';
    let errors: any[] | undefined;

    // 处理业务异常
    if (exception instanceof BusinessException) {
      statusCode = exception.statusCode;
      code = exception.code;
      message = exception.message;
      errors = exception.errors;
    }
    // 处理 HTTP 异常
    else if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (typeof exceptionResponse === 'object') {
        const res = exceptionResponse as any;
        message = res.message || exception.message;
        
        // 处理验证错误
        if (Array.isArray(res.message)) {
          errors = res.message;
          message = '数据验证失败';
          code = ErrorCodes.VALIDATION_ERROR;
        }
      }

      // 映射 HTTP 状态码到业务错误码
      code = this.mapHttpStatusToCode(statusCode, message);
    }
    // 处理 Prisma 错误
    else if (this.isPrismaError(exception)) {
      const prismaError = exception as any;
      const mapping = PrismaErrorMap[prismaError.code];
      if (mapping) {
        code = mapping.code;
        message = mapping.message;
        statusCode = code >= 4000 && code < 5000 ? 404 : 400;
      } else {
        code = ErrorCodes.DATABASE_ERROR;
        message = '数据库操作失败';
        statusCode = 500;
      }
    }
    // 处理其他错误
    else if (exception instanceof Error) {
      message = exception.message;
      // 生产环境隐藏详细错误
      if (process.env.NODE_ENV === 'production') {
        message = '服务器内部错误';
      }
    }

    // 记录错误日志
    const logMessage = `[${request.method}] ${request.url} - ${statusCode} - ${message}`;
    if (statusCode >= 500) {
      this.logger.error(logMessage, exception instanceof Error ? exception.stack : '');
    } else if (statusCode >= 400) {
      this.logger.warn(logMessage);
    }

    // 返回统一格式的响应
    response.status(statusCode).json({
      code,
      data: null,
      message,
      errors,
      timestamp: Date.now(),
      path: request.url,
    });
  }

  /**
   * 判断是否为 Prisma 错误
   */
  private isPrismaError(exception: unknown): boolean {
    return (
      exception !== null &&
      typeof exception === 'object' &&
      'code' in exception &&
      typeof (exception as any).code === 'string' &&
      (exception as any).code.startsWith('P')
    );
  }

  /**
   * HTTP 状态码映射到业务错误码
   */
  private mapHttpStatusToCode(status: number, message?: string): number {
    // 根据消息内容判断特定错误
    if (message) {
      const msgLower = message.toLowerCase();
      if (msgLower.includes('invalid_credentials') || msgLower.includes('用户名或密码错误')) {
        return ErrorCodes.INVALID_CREDENTIALS;
      }
      if (msgLower.includes('account_locked') || msgLower.includes('账号已被锁定')) {
        return ErrorCodes.ACCOUNT_LOCKED;
      }
      if (msgLower.includes('account_banned') || msgLower.includes('账号已被禁用')) {
        return ErrorCodes.ACCOUNT_BANNED;
      }
      if (msgLower.includes('captcha')) {
        return msgLower.includes('required') ? ErrorCodes.CAPTCHA_REQUIRED : ErrorCodes.CAPTCHA_INVALID;
      }
    }

    switch (status) {
      case 400:
        return ErrorCodes.BAD_REQUEST;
      case 401:
        return ErrorCodes.UNAUTHORIZED;
      case 403:
        return ErrorCodes.FORBIDDEN;
      case 404:
        return ErrorCodes.RESOURCE_NOT_FOUND;
      case 409:
        return ErrorCodes.RESOURCE_CONFLICT;
      case 429:
        return ErrorCodes.RATE_LIMIT_EXCEEDED;
      default:
        return status >= 500 ? ErrorCodes.INTERNAL_ERROR : ErrorCodes.BAD_REQUEST;
    }
  }
}
