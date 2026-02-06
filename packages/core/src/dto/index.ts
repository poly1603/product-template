import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsOptional, IsInt, Min, Max, IsString, IsIn } from 'class-validator';
import { ErrorCodes, getErrorMessage } from '../constants/error-codes';

// ===== 分页 =====

/**
 * 通用分页查询 DTO
 */
export class PaginationDto {
  @ApiProperty({ description: '页码', default: 1, required: false })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiProperty({ description: '每页数量', default: 10, required: false })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number = 10;

  @ApiProperty({ description: '搜索关键词', required: false })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({ description: '排序字段', required: false })
  @IsOptional()
  @IsString()
  sortBy?: string;

  @ApiProperty({ description: '排序方式', enum: ['asc', 'desc'], required: false })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc' = 'desc';

  get skip(): number {
    return ((this.page || 1) - 1) * (this.pageSize || 10);
  }

  get take(): number {
    return this.pageSize || 10;
  }
}

/**
 * 带有时间范围的分页查询 DTO
 */
export class DateRangePaginationDto extends PaginationDto {
  @ApiProperty({ description: '开始时间', required: false })
  @IsOptional()
  @Type(() => Date)
  startDate?: Date;

  @ApiProperty({ description: '结束时间', required: false })
  @IsOptional()
  @Type(() => Date)
  endDate?: Date;
}

/**
 * ID 参数验证
 */
export class IdParamDto {
  @ApiProperty({ description: 'ID' })
  @IsString()
  id!: string;
}

/**
 * 批量操作 DTO
 */
export class BatchIdsDto {
  @ApiProperty({ description: 'ID 列表', type: [String] })
  @IsString({ each: true })
  ids!: string[];
}

// ===== 响应 =====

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

  static success<T>(data: T, message?: string): ApiResponse<T> {
    return new ApiResponse(ErrorCodes.SUCCESS, data, message || '操作成功');
  }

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

  @ApiProperty({ description: '总数' })
  total: number;

  @ApiProperty({ description: '当前页' })
  page: number;

  @ApiProperty({ description: '每页数量' })
  pageSize: number;

  @ApiProperty({ description: '总页数' })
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

// ===== 业务异常 =====

/**
 * 业务异常类 — 用于在业务逻辑中抛出带有错误码的异常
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

  private static getHttpStatus(code: number): number {
    if (code === 0) return 200;
    if (code >= 1000 && code < 2000) return 400;
    if (code >= 2000 && code < 2005) return 401;
    if (code >= 2004 && code < 3000) return 403;
    if (code >= 3000 && code < 4000) return 400;
    if (code >= 4000 && code < 5000) return 404;
    if (code >= 5000 && code < 9000) return 400;
    return 500;
  }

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
