import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '@product/core';
import { JwtAuthGuard } from '@product/server-common';
import { WorkflowDefinitionService } from '../services/workflow-definition.service';
import { WorkflowEngineService } from '../services/workflow-engine.service';

@Controller('workflow/definitions')
@UseGuards(JwtAuthGuard)
export class WorkflowController {
  constructor(
    private readonly defService: WorkflowDefinitionService,
    private readonly engineService: WorkflowEngineService,
  ) {}

  @Post()
  async create(@CurrentUser('id') userId: string, @Body() body: any) {
    return this.defService.create({ ...body, createdBy: userId });
  }

  @Get()
  async findAll(@Query() query: any) {
    return this.defService.findAll({
      category: query.category,
      isEnabled: query.isEnabled === 'true' ? true : query.isEnabled === 'false' ? false : undefined,
      page: query.page ? Number(query.page) : undefined,
      pageSize: query.pageSize ? Number(query.pageSize) : undefined,
    });
  }

  @Get(':id')
  async findById(@Param('id') id: string) {
    return this.defService.findById(id);
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() body: any) {
    return this.defService.update(id, body);
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.defService.remove(id);
    return { success: true };
  }

  @Post(':id/start')
  async startInstance(@Param('id') id: string, @CurrentUser('id') userId: string, @Body() body: { businessKey?: string; variables?: Record<string, any> }) {
    const def = await this.defService.findById(id);
    return this.engineService.startInstance(def.key, userId, body.businessKey || '', body.variables);
  }
}
