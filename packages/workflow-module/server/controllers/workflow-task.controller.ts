import { Controller, Get, Post, Param, Body, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '@product/core';
import { JwtAuthGuard } from '@product/server-common';
import { WorkflowTaskService } from '../services/workflow-task.service';
import { WorkflowEngineService } from '../services/workflow-engine.service';

@Controller('workflow')
@UseGuards(JwtAuthGuard)
export class WorkflowTaskController {
  constructor(
    private readonly taskService: WorkflowTaskService,
    private readonly engineService: WorkflowEngineService,
  ) {}

  @Get('tasks/pending')
  async getPendingTasks(@CurrentUser('id') userId: string, @Query() query: any) {
    return this.taskService.findPendingTasks(userId, { page: query.page ? Number(query.page) : undefined, pageSize: query.pageSize ? Number(query.pageSize) : undefined });
  }

  @Get('tasks/handled')
  async getHandledTasks(@CurrentUser('id') userId: string, @Query() query: any) {
    return this.taskService.findHandledTasks(userId, { page: query.page ? Number(query.page) : undefined, pageSize: query.pageSize ? Number(query.pageSize) : undefined });
  }

  @Post('tasks/:taskId/approve')
  async approve(@Param('taskId') taskId: string, @CurrentUser('id') userId: string, @Body() body: { comment?: string }) {
    return this.taskService.approve(taskId, userId, body.comment);
  }

  @Post('tasks/:taskId/reject')
  async reject(@Param('taskId') taskId: string, @CurrentUser('id') userId: string, @Body() body: { comment?: string }) {
    return this.taskService.reject(taskId, userId, body.comment);
  }

  @Post('tasks/:taskId/transfer')
  async transfer(@Param('taskId') taskId: string, @CurrentUser('id') userId: string, @Body() body: { targetUserId: string; comment?: string }) {
    return this.taskService.transfer(taskId, userId, body.targetUserId, body.comment);
  }

  @Get('instances/mine')
  async getMyInstances(@CurrentUser('id') userId: string, @Query() query: any) {
    return this.taskService.findMyInstances(userId, { status: query.status, page: query.page ? Number(query.page) : undefined, pageSize: query.pageSize ? Number(query.pageSize) : undefined });
  }

  @Get('instances/:instanceId')
  async getInstanceDetail(@Param('instanceId') instanceId: string) {
    return this.taskService.getInstanceDetail(instanceId);
  }

  @Post('instances/:instanceId/cancel')
  async cancelInstance(@Param('instanceId') instanceId: string, @CurrentUser('id') userId: string, @Body() body: { reason?: string }) {
    // 验证发起人
    const detail = await this.taskService.getInstanceDetail(instanceId);
    if (detail.initiatorId !== userId) {
      throw new Error('只有发起人可以取消流程');
    }
    await this.engineService.cancelInstance(instanceId, body.reason);
    return { success: true };
  }

  @Get('cc/mine')
  async getMyCcRecords(@CurrentUser('id') userId: string, @Query() query: any) {
    return this.taskService.findMyCcRecords(userId, { page: query.page ? Number(query.page) : undefined, pageSize: query.pageSize ? Number(query.pageSize) : undefined });
  }

  @Get('stats')
  async getStats(@CurrentUser('id') userId: string) {
    const pendingCount = await this.engineService.countPendingTasks(userId);
    return { pendingCount };
  }
}
