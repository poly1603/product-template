import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ErrorCodes } from '../constants/error-codes';

/**
 * 统一响应格式接口
 */
export interface ApiResponseFormat<T> {
  code: number;
  data: T;
  message: string;
  timestamp: number;
}

/**
 * 响应转换拦截器
 * 将所有成功响应包装为统一格式
 */
@Injectable()
export class TransformInterceptor<T>
  implements NestInterceptor<T, ApiResponseFormat<T>>
{
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<ApiResponseFormat<T>> {
    return next.handle().pipe(
      map((data) => {
        // 如果数据已经是标准格式，直接返回
        if (data && typeof data === 'object' && 'code' in data && 'timestamp' in data) {
          return data;
        }

        // 包装为统一格式
        return {
          code: ErrorCodes.SUCCESS,
          data,
          message: '操作成功',
          timestamp: Date.now(),
        };
      }),
    );
  }
}

/**
 * 请求耗时拦截器
 * 记录请求处理时间
 */
@Injectable()
export class TimeoutInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const start = Date.now();

    return next.handle().pipe(
      map((data) => {
        const duration = Date.now() - start;
        // 可以在响应头中添加处理时间
        const response = context.switchToHttp().getResponse();
        response.setHeader('X-Response-Time', `${duration}ms`);
        return data;
      }),
    );
  }
}
