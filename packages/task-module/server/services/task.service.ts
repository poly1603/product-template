import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';
import { BusinessException } from '@product/core';

@Injectable()
export class TaskBoardService {
  constructor(private readonly prisma: PrismaService) {}

  // ── 看板 ──
  async findBoards(ownerId: string) { return this.prisma.taskBoard.findMany({ where: { ownerId, isArchived: false }, include: { _count: { select: { lists: true } } }, orderBy: { createdAt: 'desc' } }); }
  async createBoard(data: { name: string; description?: string; ownerId: string }) { return this.prisma.taskBoard.create({ data: data as any }); }
  async updateBoard(id: string, data: any) { return this.prisma.taskBoard.update({ where: { id }, data }); }
  async deleteBoard(id: string) { await this.prisma.taskBoard.delete({ where: { id } }); }

  async getBoardDetail(id: string) {
    const board = await this.prisma.taskBoard.findUnique({ where: { id }, include: { lists: { include: { tasks: { orderBy: { sortOrder: 'asc' } } }, orderBy: { sortOrder: 'asc' } } } });
    if (!board) throw BusinessException.notFound('看板不存在');
    return board;
  }

  // ── 列表 ──
  async createList(boardId: string, data: { name: string }) { return this.prisma.taskList.create({ data: { boardId, name: data.name } }); }
  async updateList(id: string, data: any) { return this.prisma.taskList.update({ where: { id }, data }); }
  async deleteList(id: string) { await this.prisma.taskList.delete({ where: { id } }); }

  // ── 任务 ──
  async createTask(listId: string, data: { title: string; description?: string; priority?: string; assigneeId?: string; dueDate?: string }) {
    return this.prisma.taskItem.create({ data: { listId, title: data.title, description: data.description, priority: (data.priority || 'MEDIUM') as any, assigneeId: data.assigneeId, dueDate: data.dueDate ? new Date(data.dueDate) : undefined } });
  }
  async updateTask(id: string, data: any) {
    if (data.dueDate) data.dueDate = new Date(data.dueDate);
    return this.prisma.taskItem.update({ where: { id }, data });
  }
  async deleteTask(id: string) { await this.prisma.taskItem.delete({ where: { id } }); }

  async findMyTasks(assigneeId: string, query: { state?: string; page?: number; pageSize?: number }) {
    const page = query.page || 1; const pageSize = query.pageSize || 50;
    const where: any = { assigneeId };
    if (query.state) where.state = query.state;
    const [items, total] = await Promise.all([
      this.prisma.taskItem.findMany({ where, include: { list: { include: { board: true } } }, orderBy: { updatedAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
      this.prisma.taskItem.count({ where }),
    ]);
    return { items, total, page, pageSize };
  }
}
