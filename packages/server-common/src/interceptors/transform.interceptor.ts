import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ErrorCodes } from '@product/core';

export interface ApiResponseFormat<T> {
  code: number;
  data: T;
  message: string;
  timestamp: number;
}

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
        if (data && typeof data === 'object' && 'code' in data && 'timestamp' in data) {
          return data;
        }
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

@Injectable()
export class TimeoutInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const start = Date.now();
    return next.handle().pipe(
      map((data) => {
        const duration = Date.now() - start;
        const response = context.switchToHttp().getResponse();
        response.setHeader('X-Response-Time', `${duration}ms`);
        return data;
      }),
    );
  }
}
