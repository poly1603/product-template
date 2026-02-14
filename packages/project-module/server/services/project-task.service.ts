import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';

@Injectable()
export class ProjectTaskService {
  constructor(private readonly prisma: PrismaService) {}

  async findByProject(projectId: string, query: { status?: string; page?: number; pageSize?: number }) {
    const page = query.page || 1; const pageSize = query.pageSize || 50;
    const where: any = { projectId }; if (query.status) where.status = query.status;
    const [items, total] = await Promise.all([this.prisma.projectTask.findMany({ where, orderBy: { sortOrder: 'asc' }, skip: (page - 1) * pageSize, take: pageSize }), this.prisma.projectTask.count({ where })]);
    return { items, total, page, pageSize };
  }

  async create(data: { projectId: string; title: string; description?: string; priority?: string; assigneeId?: string; dueDate?: string; estimateHours?: number }) {
    return this.prisma.projectTask.create({ data: { projectId: data.projectId, title: data.title, description: data.description, priority: (data.priority || 'MEDIUM') as any, assigneeId: data.assigneeId, dueDate: data.dueDate ? new Date(data.dueDate) : undefined, estimateHours: data.estimateHours } });
  }

  async update(id: string, data: any) { return this.prisma.projectTask.update({ where: { id }, data }); }
  async remove(id: string) { await this.prisma.projectTask.delete({ where: { id } }); }

  async addComment(taskId: string, userId: string, content: string) {
    return this.prisma.taskComment.create({ data: { taskId, userId, content } });
  }

  async logWork(projectId: string, userId: string, data: { date: string; hours: number; description?: string }) {
    return this.prisma.workLog.create({ data: { projectId, userId, date: new Date(data.date), hours: data.hours, description: data.description } });
  }

  async findWorkLogs(query: { userId: string; page?: number; pageSize?: number }) {
    const page = query.page || 1; const pageSize = query.pageSize || 20;
    const [items, total] = await Promise.all([
      this.prisma.workLog.findMany({ where: { userId: query.userId }, include: { project: true }, orderBy: { date: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
      this.prisma.workLog.count({ where: { userId: query.userId } }),
    ]);
    return { items, total, page, pageSize };
  }

  async updateWorkLog(id: string, data: any) {
    if (data.date) data.date = new Date(data.date);
    return this.prisma.workLog.update({ where: { id }, data });
  }

  async deleteWorkLog(id: string) { await this.prisma.workLog.delete({ where: { id } }); }
}
