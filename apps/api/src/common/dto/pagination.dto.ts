import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsOptional, IsInt, Min, Max, IsString, IsIn } from 'class-validator';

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

  /**
   * 获取 skip 值（用于 Prisma）
   */
  get skip(): number {
    return ((this.page || 1) - 1) * (this.pageSize || 10);
  }

  /**
   * 获取 take 值（用于 Prisma）
   */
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
