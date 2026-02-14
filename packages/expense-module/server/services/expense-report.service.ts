import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';
import { BusinessException } from '@product/core';

@Injectable()
export class ExpenseReportService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, data: { title: string; remark?: string; items?: Array<{ categoryId: string; amount: number; date: string; description?: string }> }) {
    const totalAmount = (data.items || []).reduce((s, i) => s + i.amount, 0);
    return this.prisma.expenseReport.create({ data: { userId, title: data.title, remark: data.remark, totalAmount, items: data.items?.length ? { create: data.items.map(i => ({ categoryId: i.categoryId, amount: i.amount, date: new Date(i.date), description: i.description })) } : undefined }, include: { items: true } });
  }

  async submit(id: string, userId: string) {
    const r = await this.prisma.expenseReport.findUnique({ where: { id } });
    if (!r) throw BusinessException.notFound('报销单不存在');
    if (r.userId !== userId) throw BusinessException.forbidden('无权操作');
    if (r.status !== 'DRAFT') throw BusinessException.badRequest('只能提交草稿状态的报销单');
    return this.prisma.expenseReport.update({ where: { id }, data: { status: 'PENDING' } });
  }

  async findByUser(userId: string, query: { status?: string; page?: number; pageSize?: number }) {
    const page = query.page || 1; const pageSize = query.pageSize || 20;
    const where: any = { userId }; if (query.status) where.status = query.status;
    const [items, total] = await Promise.all([this.prisma.expenseReport.findMany({ where, include: { items: true }, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }), this.prisma.expenseReport.count({ where })]);
    return { items, total, page, pageSize };
  }

  async findById(id: string) {
    const r = await this.prisma.expenseReport.findUnique({ where: { id }, include: { items: { include: { category: true } } } });
    if (!r) throw BusinessException.notFound('报销单不存在');
    return r;
  }

  async approve(id: string) { return this.prisma.expenseReport.update({ where: { id }, data: { status: 'APPROVED', approvedAt: new Date() } }); }
  async reject(id: string, reason: string) { return this.prisma.expenseReport.update({ where: { id }, data: { status: 'REJECTED', rejectReason: reason } }); }
  async markPaid(id: string) { return this.prisma.expenseReport.update({ where: { id }, data: { status: 'PAID', paidAt: new Date() } }); }
}