import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '@product/core';
import { JwtAuthGuard } from '@product/server-common';
import { SealService } from '../services/seal.service';

@Controller('seals')
@UseGuards(JwtAuthGuard)
export class SealController {
  constructor(private readonly service: SealService) {}

  @Get()
  async findAll() { return this.service.findAll(); }
  @Post()
  async create(@Body() body: any) { return this.service.create(body); }
  @Put(':id')
  async update(@Param('id') id: string, @Body() body: any) { return this.service.update(id, body); }
  @Delete(':id')
  async remove(@Param('id') id: string) { await this.service.remove(id); return { success: true }; }

  @Post('apply')
  async apply(@CurrentUser('id') userId: string, @Body() body: any) { return this.service.apply(userId, body); }
  @Get('applications')
  async getApplications(@CurrentUser('id') userId: string, @Query() q: any) { return this.service.findApplications({ userId: q.all ? undefined : userId, status: q.status, page: q.page ? +q.page : undefined, pageSize: q.pageSize ? +q.pageSize : undefined }); }
  @Post('applications/:id/approve')
  async approve(@Param('id') id: string, @CurrentUser('id') userId: string) { return this.service.approve(id, userId); }
  @Post('applications/:id/reject')
  async reject(@Param('id') id: string) { return this.service.reject(id); }

  @Post('usage')
  async logUsage(@CurrentUser('id') userId: string, @Body() body: any) { return this.service.logUsage({ ...body, userId }); }
  @Get('logs')
  async getLogs(@Query() q: any) { return this.service.findUsageLogs({ sealId: q.sealId, page: q.page ? +q.page : undefined, pageSize: q.pageSize ? +q.pageSize : undefined }); }
}
