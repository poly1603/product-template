import { ApiProperty } from '@nestjs/swagger';
import { ErrorCodes, getErrorMessage } from '../constants/error-codes';

/**
 * 统一 API 响应格式
 */
export class ApiResponse<T = any> {
  @ApiProperty({ description: '状态码，0 表示成功', example: 0 })
  code: number;

  @ApiProperty({ description: '响应数据' })
  data: T | null;

  @ApiProperty({ description: '响应消息', example: '操作成功' })
  message: string;

  @ApiProperty({ description: '时间戳', example: 1706860800000 })
  timestamp: number;

  constructor(code: number, data: T | null, message?: string) {
    this.code = code;
    this.data = data;
    this.message = message || getErrorMessage(code);
    this.timestamp = Date.now();
  }

  /**
   * 成功响应
   */
  static success<T>(data: T, message?: string): ApiResponse<T> {
    return new ApiResponse(ErrorCodes.SUCCESS, data, message || '操作成功');
  }

  /**
   * 错误响应
   */
  static error(code: number, message?: string): ApiResponse<null> {
    return new ApiResponse(code, null, message);
  }
}

/**
 * 分页响应数据结构
 */
export class PaginatedData<T> {
  @ApiProperty({ description: '数据列表' })
  items: T[];

  @ApiProperty({ description: '总数', example: 100 })
  total: number;

  @ApiProperty({ description: '当前页', example: 1 })
  page: number;

  @ApiProperty({ description: '每页数量', example: 10 })
  pageSize: number;

  @ApiProperty({ description: '总页数', example: 10 })
  totalPages: number;

  constructor(items: T[], total: number, page: number, pageSize: number) {
    this.items = items;
    this.total = total;
    this.page = page;
    this.pageSize = pageSize;
    this.totalPages = Math.ceil(total / pageSize);
  }
}

/**
 * 分页响应
 */
export class PaginatedResponse<T> extends ApiResponse<PaginatedData<T>> {
  static paginated<T>(
    items: T[],
    total: number,
    page: number,
    pageSize: number,
    message?: string
  ): ApiResponse<PaginatedData<T>> {
    const data = new PaginatedData(items, total, page, pageSize);
    return ApiResponse.success(data, message);
  }
}

/**
 * 业务异常类
 * 用于在业务逻辑中抛出带有错误码的异常
 */
export class BusinessException extends Error {
  public readonly code: number;
  public readonly statusCode: number;
  public readonly errors?: any[];

  constructor(code: number, message?: string, statusCode?: number, errors?: any[]) {
    super(message || getErrorMessage(code));
    this.code = code;
    this.statusCode = statusCode || BusinessException.getHttpStatus(code);
    this.errors = errors;
  }

  /**
   * 根据错误码获取 HTTP 状态码
   */
  private static getHttpStatus(code: number): number {
    if (code === 0) return 200;
    if (code >= 1000 && code < 2000) return 400; // Bad Request
    if (code >= 2000 && code < 2005) return 401; // Unauthorized
    if (code >= 2004 && code < 3000) return 403; // Forbidden
    if (code >= 3000 && code < 4000) return 400; // User errors -> Bad Request
    if (code >= 4000 && code < 5000) return 404; // Not Found
    if (code >= 5000 && code < 9000) return 400; // Business errors -> Bad Request
    return 500; // Internal Server Error
  }

  // 常用的快捷方法
  static badRequest(message?: string): BusinessException {
    return new BusinessException(ErrorCodes.BAD_REQUEST, message);
  }

  static unauthorized(message?: string): BusinessException {
    return new BusinessException(ErrorCodes.UNAUTHORIZED, message);
  }

  static forbidden(message?: string): BusinessException {
    return new BusinessException(ErrorCodes.FORBIDDEN, message);
  }

  static notFound(message?: string): BusinessException {
    return new BusinessException(ErrorCodes.RESOURCE_NOT_FOUND, message);
  }

  static conflict(message?: string): BusinessException {
    return new BusinessException(ErrorCodes.RESOURCE_CONFLICT, message);
  }

  static validation(errors: any[]): BusinessException {
    return new BusinessException(ErrorCodes.VALIDATION_ERROR, '数据验证失败', 400, errors);
  }
}
