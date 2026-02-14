import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '@product/core';
import { JwtAuthGuard } from '@product/server-common';
import { ProjectService } from '../services/project.service';
import { ProjectTaskService } from '../services/project-task.service';

@Controller('projects')
@UseGuards(JwtAuthGuard)
export class ProjectController {
  constructor(private readonly projectService: ProjectService, private readonly taskService: ProjectTaskService) {}

  @Post()
  async create(@CurrentUser('id') userId: string, @Body() body: any) { return this.projectService.create({ ...body, ownerId: userId }); }
  @Get()
  async findAll(@Query() q: any) { return this.projectService.findAll({ status: q.status, page: q.page ? Number(q.page) : undefined, pageSize: q.pageSize ? Number(q.pageSize) : undefined }); }
  @Get(':id')
  async findById(@Param('id') id: string) { return this.projectService.findById(id); }
  @Put(':id')
  async update(@Param('id') id: string, @Body() body: any) { return this.projectService.update(id, body); }
  @Delete(':id')
  async remove(@Param('id') id: string) { await this.projectService.remove(id); return { success: true }; }

  @Get(':id/tasks')
  async getTasks(@Param('id') id: string, @Query() q: any) { return this.taskService.findByProject(id, { status: q.status, page: q.page ? Number(q.page) : undefined, pageSize: q.pageSize ? Number(q.pageSize) : undefined }); }
  @Post(':id/tasks')
  async createTask(@Param('id') id: string, @Body() body: any) { return this.taskService.create({ ...body, projectId: id }); }
  @Put('tasks/:taskId')
  async updateTask(@Param('taskId') taskId: string, @Body() body: any) { return this.taskService.update(taskId, body); }
  @Delete('tasks/:taskId')
  async deleteTask(@Param('taskId') taskId: string) { await this.taskService.remove(taskId); return { success: true }; }

  @Post('tasks/:taskId/comments')
  async addComment(@Param('taskId') taskId: string, @CurrentUser('id') userId: string, @Body() body: { content: string }) { return this.taskService.addComment(taskId, userId, body.content); }

  @Get('work-logs')
  async getWorkLogs(@CurrentUser('id') userId: string, @Query() q: any) { return this.taskService.findWorkLogs({ userId, page: q.page ? Number(q.page) : undefined, pageSize: q.pageSize ? Number(q.pageSize) : undefined }); }
  @Post(':id/work-logs')
  async logWork(@Param('id') id: string, @CurrentUser('id') userId: string, @Body() body: any) { return this.taskService.logWork(id, userId, body); }
  @Put('work-logs/:id')
  async updateWorkLog(@Param('id') id: string, @Body() body: any) { return this.taskService.updateWorkLog(id, body); }
  @Delete('work-logs/:id')
  async deleteWorkLog(@Param('id') id: string) { await this.taskService.deleteWorkLog(id); return { success: true }; }
}
