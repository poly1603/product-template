import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '@product/core';
import { JwtAuthGuard } from '@product/server-common';
import { AttendanceRuleService } from '../services/attendance-rule.service';
import { AttendanceRecordService } from '../services/attendance-record.service';

@Controller('attendance')
@UseGuards(JwtAuthGuard)
export class AttendanceController {
  constructor(private readonly ruleService: AttendanceRuleService, private readonly recordService: AttendanceRecordService) {}

  @Post('check-in')
  async checkIn(@CurrentUser('id') userId: string, @Body() body: { location?: string; device?: string }) { return this.recordService.checkIn(userId, body); }
  @Post('check-out')
  async checkOut(@CurrentUser('id') userId: string, @Body() body: { location?: string; device?: string }) { return this.recordService.checkOut(userId, body); }
  @Get('records')
  async getRecords(@CurrentUser('id') userId: string, @Query() query: any) { return this.recordService.findByUser(userId, { month: query.month, page: query.page ? Number(query.page) : undefined, pageSize: query.pageSize ? Number(query.pageSize) : undefined }); }
  @Get('stats')
  async getStats(@CurrentUser('id') userId: string) { return this.recordService.getStats(userId); }
  @Get('rules')
  async getRules() { return this.ruleService.findAll(); }
  @Post('rules')
  async createRule(@Body() body: any) { return this.ruleService.create(body); }
  @Put('rules/:id')
  async updateRule(@Param('id') id: string, @Body() body: any) { return this.ruleService.update(id, body); }
  @Delete('rules/:id')
  async deleteRule(@Param('id') id: string) { await this.ruleService.remove(id); return { success: true }; }
}