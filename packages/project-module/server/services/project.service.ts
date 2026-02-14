import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';
import { BusinessException } from '@product/core';

@Injectable()
export class ProjectService {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: { name: string; code: string; description?: string; ownerId: string; startDate?: string; endDate?: string }) {
    return this.prisma.project.create({ data: { name: data.name, code: data.code, description: data.description, ownerId: data.ownerId, startDate: data.startDate ? new Date(data.startDate) : undefined, endDate: data.endDate ? new Date(data.endDate) : undefined, members: { create: { userId: data.ownerId, role: 'OWNER' } } }, include: { members: true } });
  }

  async findAll(query: { status?: string; page?: number; pageSize?: number }) {
    const page = query.page || 1; const pageSize = query.pageSize || 20;
    const where: any = {}; if (query.status) where.status = query.status;
    const [items, total] = await Promise.all([this.prisma.project.findMany({ where, include: { _count: { select: { tasks: true, members: true } } }, orderBy: { updatedAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }), this.prisma.project.count({ where })]);
    return { items, total, page, pageSize };
  }

  async findById(id: string) {
    const p = await this.prisma.project.findUnique({ where: { id }, include: { members: true, milestones: { orderBy: { dueDate: 'asc' } }, _count: { select: { tasks: true } } } });
    if (!p) throw BusinessException.notFound('项目不存在');
    return p;
  }

  async update(id: string, data: any) { return this.prisma.project.update({ where: { id }, data }); }
  async remove(id: string) { await this.prisma.project.delete({ where: { id } }); }
}