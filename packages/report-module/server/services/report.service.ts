import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';
import { BusinessException } from '@product/core';

@Injectable()
export class ReportService {
  constructor(private readonly prisma: PrismaService) {}

  // ── 模板 ──
  async findAllTemplates(query: { type?: string; page?: number; pageSize?: number }) {
    const page = query.page || 1; const pageSize = query.pageSize || 20;
    const where: any = { isEnabled: true };
    if (query.type) where.type = query.type;
    const [items, total] = await Promise.all([
      this.prisma.reportTemplate.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
      this.prisma.reportTemplate.count({ where }),
    ]);
    return { items, total, page, pageSize };
  }
  async createTemplate(data: { name: string; type?: string; description?: string; queryConfig?: string; chartConfig?: string }) {
    return this.prisma.reportTemplate.create({ data: { name: data.name, type: (data.type || 'CUSTOM') as any, description: data.description, queryConfig: data.queryConfig, chartConfig: data.chartConfig } });
  }
  async updateTemplate(id: string, data: any) { return this.prisma.reportTemplate.update({ where: { id }, data }); }
  async deleteTemplate(id: string) { await this.prisma.reportTemplate.delete({ where: { id } }); }

  async findTemplateById(id: string) {
    const t = await this.prisma.reportTemplate.findUnique({ where: { id }, include: { snapshots: { orderBy: { createdAt: 'desc' }, take: 10 } } });
    if (!t) throw BusinessException.notFound('报表模板不存在');
    return t;
  }

  async getStats() {
    const [total, generated] = await Promise.all([
      this.prisma.reportTemplate.count({ where: { isEnabled: true } }),
      this.prisma.reportSnapshot.count(),
    ]);
    return { total, generated, pending: Math.max(0, total - generated) };
  }

  // ── 快照 ──
  async generateSnapshot(templateId: string, userId: string) {
    const template = await this.prisma.reportTemplate.findUnique({ where: { id: templateId } });
    if (!template) throw BusinessException.notFound('模板不存在');
    // 模拟数据生成
    const data = JSON.stringify({ generatedAt: new Date().toISOString(), templateName: template.name, summary: '报表数据生成成功' });
    return this.prisma.reportSnapshot.create({ data: { templateId, data, generatedBy: userId } });
  }

  async findSnapshots(templateId: string, query: { page?: number; pageSize?: number }) {
    const page = query.page || 1; const pageSize = query.pageSize || 20;
    const [items, total] = await Promise.all([
      this.prisma.reportSnapshot.findMany({ where: { templateId }, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
      this.prisma.reportSnapshot.count({ where: { templateId } }),
    ]);
    return { items, total, page, pageSize };
  }
}
