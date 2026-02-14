import {
  Controller,
  Get,
  Post,
  Query,
  Body,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '@product/server-common';
import { SystemLogService, SystemLogQueryDto } from './system-log.service';

@Controller('admin/system-logs')
@UseGuards(JwtAuthGuard)
export class AdminSystemLogController {
  constructor(private readonly systemLogService: SystemLogService) {}

  /** 分页查询系统日志 */
  @Get()
  async findAll(@Query() query: SystemLogQueryDto) {
    return this.systemLogService.findAll(query);
  }

  /** 统计信息 */
  @Get('stats')
  async getStats() {
    return this.systemLogService.getStats();
  }

  /** 清理旧日志 */
  @Post('cleanup')
  async cleanup(@Body() dto: { days?: number }) {
    const days = Number(dto.days) || 30;
    return this.systemLogService.cleanup(days);
  }
}
