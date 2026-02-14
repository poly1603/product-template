import { Controller, Get, Post, Param, Body, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '@product/core';
import { JwtAuthGuard } from '@product/server-common';
import { LeaveService } from '../services/leave.service';

@Controller('hr/leave')
@UseGuards(JwtAuthGuard)
export class LeaveController {
  constructor(private readonly service: LeaveService) {}

  @Post()
  create(@CurrentUser('id') userId: string, @Body() dto: any) { return this.service.create(userId, dto); }

  @Get('mine')
  getMyRequests(@CurrentUser('id') userId: string, @Query() query: any) { return this.service.getMyRequests(userId, query); }

  @Get(':id')
  getDetail(@Param('id') id: string) { return this.service.getDetail(id); }

  @Post(':id/cancel')
  cancel(@CurrentUser('id') userId: string, @Param('id') id: string) { return this.service.cancel(userId, id); }
}
