import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '@product/core';
import { JwtAuthGuard } from '@product/server-common';
import { TaskBoardService } from '../services/task.service';

@Controller('tasks')
@UseGuards(JwtAuthGuard)
export class TaskController {
  constructor(private readonly service: TaskBoardService) {}

  // 看板
  @Get('boards')
  async getBoards(@CurrentUser('id') userId: string) { return this.service.findBoards(userId); }
  @Post('boards')
  async createBoard(@CurrentUser('id') userId: string, @Body() body: any) { return this.service.createBoard({ ...body, ownerId: userId }); }
  @Get('boards/:id')
  async getBoardDetail(@Param('id') id: string) { return this.service.getBoardDetail(id); }
  @Put('boards/:id')
  async updateBoard(@Param('id') id: string, @Body() body: any) { return this.service.updateBoard(id, body); }
  @Delete('boards/:id')
  async deleteBoard(@Param('id') id: string) { await this.service.deleteBoard(id); return { success: true }; }

  // 列表
  @Post('boards/:id/lists')
  async createList(@Param('id') boardId: string, @Body() body: any) { return this.service.createList(boardId, body); }
  @Put('lists/:id')
  async updateList(@Param('id') id: string, @Body() body: any) { return this.service.updateList(id, body); }
  @Delete('lists/:id')
  async deleteList(@Param('id') id: string) { await this.service.deleteList(id); return { success: true }; }

  // 任务
  @Post('lists/:id/items')
  async createTask(@Param('id') listId: string, @Body() body: any) { return this.service.createTask(listId, body); }
  @Put('items/:id')
  async updateTask(@Param('id') id: string, @Body() body: any) { return this.service.updateTask(id, body); }
  @Delete('items/:id')
  async deleteTask(@Param('id') id: string) { await this.service.deleteTask(id); return { success: true }; }

  // 我的任务
  @Get('mine')
  async getMyTasks(@CurrentUser('id') userId: string, @Query() q: any) { return this.service.findMyTasks(userId, { state: q.state, page: q.page ? +q.page : undefined, pageSize: q.pageSize ? +q.pageSize : undefined }); }
}
