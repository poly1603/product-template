import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';
import { BusinessException } from '@product/core';

@Injectable()
export class SealService {
  constructor(private readonly prisma: PrismaService) {}

  // ── 印章 ──
  async findAll() { return this.prisma.seal.findMany({ orderBy: { createdAt: 'desc' } }); }
  async create(data: { name: string; type?: string; keeper?: string }) { return this.prisma.seal.create({ data: { name: data.name, type: (data.type || 'OFFICIAL') as any, keeper: data.keeper } }); }
  async update(id: string, data: any) { return this.prisma.seal.update({ where: { id }, data }); }
  async remove(id: string) { await this.prisma.seal.delete({ where: { id } }); }

  // ── 用章申请 ──
  async apply(userId: string, data: { sealId: string; purpose: string; documentName?: string; copies?: number }) {
    return this.prisma.sealApplication.create({ data: { sealId: data.sealId, userId, purpose: data.purpose, documentName: data.documentName, copies: data.copies || 1 } });
  }
  async findApplications(query: { userId?: string; status?: string; page?: number; pageSize?: number }) {
    const page = query.page || 1; const pageSize = query.pageSize || 20;
    const where: any = {};
    if (query.userId) where.userId = query.userId;
    if (query.status) where.status = query.status;
    const [items, total] = await Promise.all([
      this.prisma.sealApplication.findMany({ where, include: { seal: true }, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
      this.prisma.sealApplication.count({ where }),
    ]);
    return { items, total, page, pageSize };
  }
  async approve(id: string, approvedBy: string) {
    return this.prisma.sealApplication.update({ where: { id }, data: { status: 'APPROVED', approvedBy, approvedAt: new Date() } });
  }
  async reject(id: string) { return this.prisma.sealApplication.update({ where: { id }, data: { status: 'REJECTED' } }); }

  // ── 使用记录 ──
  async logUsage(data: { sealId: string; userId: string; applicationId?: string; documentName?: string; remark?: string }) {
    return this.prisma.sealUsageLog.create({ data });
  }
  async findUsageLogs(query: { sealId?: string; page?: number; pageSize?: number }) {
    const page = query.page || 1; const pageSize = query.pageSize || 20;
    const where: any = {};
    if (query.sealId) where.sealId = query.sealId;
    const [items, total] = await Promise.all([
      this.prisma.sealUsageLog.findMany({ where, include: { seal: true }, orderBy: { usedAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
      this.prisma.sealUsageLog.count({ where }),
    ]);
    return { items, total, page, pageSize };
  }
}
