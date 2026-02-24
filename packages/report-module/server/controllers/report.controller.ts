import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '@product/core';
import { JwtAuthGuard } from '@product/server-common';
import { ReportService } from '../services/report.service';

@Controller('reports')
@UseGuards(JwtAuthGuard)
export class ReportController {
  constructor(private readonly service: ReportService) {}

  @Get('stats')
  async getStats() { return this.service.getStats(); }
  @Get()
  async findAll(@Query() q: any) { return this.service.findAllTemplates({ type: q.type, page: q.page ? +q.page : undefined, pageSize: q.pageSize ? +q.pageSize : undefined }); }
  @Post()
  async create(@Body() body: any) { return this.service.createTemplate(body); }
  @Get(':id')
  async findById(@Param('id') id: string) {
    if (id === 'stats') return this.service.getStats();
    return this.service.findTemplateById(id);
  }
  @Put(':id')
  async update(@Param('id') id: string, @Body() body: any) { return this.service.updateTemplate(id, body); }
  @Delete(':id')
  async remove(@Param('id') id: string) { await this.service.deleteTemplate(id); return { success: true }; }

  @Post(':id/generate')
  async generate(@Param('id') id: string, @CurrentUser('id') userId: string) { return this.service.generateSnapshot(id, userId); }
  @Get(':id/snapshots')
  async getSnapshots(@Param('id') id: string, @Query() q: any) { return this.service.findSnapshots(id, { page: q.page ? +q.page : undefined, pageSize: q.pageSize ? +q.pageSize : undefined }); }
}
