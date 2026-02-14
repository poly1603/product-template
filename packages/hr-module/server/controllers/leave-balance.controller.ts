import { Controller, Get, Post, Body, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '@product/core';
import { JwtAuthGuard } from '@product/server-common';
import { LeaveBalanceService } from '../services/leave-balance.service';

@Controller('hr/balance')
@UseGuards(JwtAuthGuard)
export class LeaveBalanceController {
  constructor(private readonly service: LeaveBalanceService) {}

  @Get()
  getMyBalance(@CurrentUser('id') userId: string, @Query('year') year?: string) {
    const y = year ? Number(year) : new Date().getFullYear();
    return this.service.getMyBalance(userId, y);
  }

  @Get('overtime')
  getOvertimeBalance(@CurrentUser('id') userId: string, @Query('year') year?: string) {
    const y = year ? Number(year) : new Date().getFullYear();
    return this.service.getOvertimeBalance(userId, y);
  }

  @Get('all')
  getAllBalances(@Query() query: any) {
    return this.service.getAllBalances({
      year: query.year ? Number(query.year) : new Date().getFullYear(),
      page: query.page ? Number(query.page) : 1,
      pageSize: query.pageSize ? Number(query.pageSize) : 20,
      search: query.search, organizationId: query.organizationId, typeId: query.typeId,
    });
  }

  @Post('init')
  initBalance(@Body() data: { userId: string; typeId: string; year: number; totalHours: number; memo?: string }) {
    return this.service.initBalance(data);
  }

  @Post('batch-grant')
  batchGrant(@Body() data: { typeId: string; year: number; hours?: number; scope: 'ALL' | 'ORG'; organizationId?: string; memo?: string }) {
    return this.service.batchGrant(data);
  }
}
