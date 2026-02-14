import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';
import { BusinessException } from '@product/core';

@Injectable()
export class ContractService {
  constructor(private readonly prisma: PrismaService) {}

  // ── 合同模板 ──
  async findAllTemplates() {
    return this.prisma.contractTemplate.findMany({ where: { isEnabled: true }, orderBy: { createdAt: 'desc' } });
  }
  async createTemplate(data: { name: string; content: string }) {
    return this.prisma.contractTemplate.create({ data });
  }
  async updateTemplate(id: string, data: any) {
    return this.prisma.contractTemplate.update({ where: { id }, data });
  }
  async deleteTemplate(id: string) {
    await this.prisma.contractTemplate.delete({ where: { id } });
  }

  // ── 合同 ──
  async create(data: { code: string; title: string; type?: string; partyA: string; partyB: string; amount?: number; startDate?: string; endDate?: string; content?: string; ownerId: string }) {
    return this.prisma.contract.create({
      data: {
        code: data.code, title: data.title, type: (data.type || 'OTHER') as any,
        partyA: data.partyA, partyB: data.partyB, amount: data.amount || 0,
        startDate: data.startDate ? new Date(data.startDate) : undefined,
        endDate: data.endDate ? new Date(data.endDate) : undefined,
        content: data.content, ownerId: data.ownerId,
      },
    });
  }

  async findAll(query: { status?: string; keyword?: string; page?: number; pageSize?: number }) {
    const page = query.page || 1;
    const pageSize = query.pageSize || 20;
    const where: any = {};
    if (query.status) where.status = query.status;
    if (query.keyword) where.OR = [{ title: { contains: query.keyword } }, { code: { contains: query.keyword } }, { partyA: { contains: query.keyword } }, { partyB: { contains: query.keyword } }];
    const [items, total] = await Promise.all([
      this.prisma.contract.findMany({ where, include: { reminders: true }, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
      this.prisma.contract.count({ where }),
    ]);
    return { items, total, page, pageSize };
  }

  async findById(id: string) {
    const c = await this.prisma.contract.findUnique({ where: { id }, include: { reminders: true } });
    if (!c) throw BusinessException.notFound('合同不存在');
    return c;
  }

  async update(id: string, data: any) {
    if (data.startDate) data.startDate = new Date(data.startDate);
    if (data.endDate) data.endDate = new Date(data.endDate);
    if (data.signDate) data.signDate = new Date(data.signDate);
    return this.prisma.contract.update({ where: { id }, data });
  }

  async remove(id: string) {
    await this.prisma.contract.delete({ where: { id } });
  }

  // ── 提醒 ──
  async addReminder(contractId: string, data: { type: string; remindDate: string; message?: string }) {
    return this.prisma.contractReminder.create({ data: { contractId, type: data.type, remindDate: new Date(data.remindDate), message: data.message } });
  }
  async deleteReminder(id: string) {
    await this.prisma.contractReminder.delete({ where: { id } });
  }
}
