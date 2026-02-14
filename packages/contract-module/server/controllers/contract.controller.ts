import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '@product/core';
import { JwtAuthGuard } from '@product/server-common';
import { ContractService } from '../services/contract.service';

@Controller('contracts')
@UseGuards(JwtAuthGuard)
export class ContractController {
  constructor(private readonly service: ContractService) {}

  // 模板
  @Get('templates')
  async getTemplates() { return this.service.findAllTemplates(); }
  @Post('templates')
  async createTemplate(@Body() body: any) { return this.service.createTemplate(body); }
  @Put('templates/:id')
  async updateTemplate(@Param('id') id: string, @Body() body: any) { return this.service.updateTemplate(id, body); }
  @Delete('templates/:id')
  async deleteTemplate(@Param('id') id: string) { await this.service.deleteTemplate(id); return { success: true }; }

  // 合同
  @Post()
  async create(@CurrentUser('id') userId: string, @Body() body: any) { return this.service.create({ ...body, ownerId: userId }); }
  @Get()
  async findAll(@Query() q: any) { return this.service.findAll({ status: q.status, keyword: q.keyword, page: q.page ? +q.page : undefined, pageSize: q.pageSize ? +q.pageSize : undefined }); }
  @Get(':id')
  async findById(@Param('id') id: string) { return this.service.findById(id); }
  @Put(':id')
  async update(@Param('id') id: string, @Body() body: any) { return this.service.update(id, body); }
  @Delete(':id')
  async remove(@Param('id') id: string) { await this.service.remove(id); return { success: true }; }

  // 提醒
  @Post(':id/reminders')
  async addReminder(@Param('id') id: string, @Body() body: any) { return this.service.addReminder(id, body); }
  @Delete('reminders/:rid')
  async deleteReminder(@Param('rid') rid: string) { await this.service.deleteReminder(rid); return { success: true }; }
}
