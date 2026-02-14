import {
  Controller,
  Get,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '@product/server-common';
import { AuditService, AuditLogQueryDto } from './audit.service';

@Controller('admin/audit-logs')
@UseGuards(JwtAuthGuard)
export class AdminAuditController {
  constructor(private readonly auditService: AuditService) {}

  /** 分页查询审计日志 */
  @Get()
  async findAll(@Query() query: AuditLogQueryDto) {
    return this.auditService.findAll(query);
  }

  /** 统计信息 */
  @Get('stats')
  async getStats() {
    return this.auditService.getStats();
  }
}
