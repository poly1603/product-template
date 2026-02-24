import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';

@Injectable()
export class PerformanceService {
  constructor(
    @Inject('PrismaService') private readonly prisma: PrismaService & Record<string, any>,
  ) {}

  /* ──── Cycles ──── */
  async findAllCycles(query: any) {
    const { status, page = 1, pageSize = 20 } = query;
    const where: any = {};
    if (status) where.status = status;
    const [items, total] = await Promise.all([
      this.prisma.performanceCycle.findMany({ where, include: { _count: { select: { reviews: true } } }, skip: (page - 1) * pageSize, take: +pageSize, orderBy: { startDate: 'desc' } }),
      this.prisma.performanceCycle.count({ where }),
    ]);
    return { items, total };
  }
  async createCycle(data: any) { return this.prisma.performanceCycle.create({ data }); }
  async updateCycle(id: string, data: any) { return this.prisma.performanceCycle.update({ where: { id }, data }); }
  async deleteCycle(id: string) { return this.prisma.performanceCycle.delete({ where: { id } }); }

  /* ──── KPI Templates ──── */
  async findAllKpis(query: any) {
    const { keyword, page = 1, pageSize = 20 } = query;
    const where: any = {};
    if (keyword) where.name = { contains: keyword };
    const [items, total] = await Promise.all([
      this.prisma.kpiTemplate.findMany({ where, skip: (page - 1) * pageSize, take: +pageSize, orderBy: { createdAt: 'desc' } }),
      this.prisma.kpiTemplate.count({ where }),
    ]);
    return { items, total };
  }
  async createKpi(data: any) { return this.prisma.kpiTemplate.create({ data }); }
  async updateKpi(id: string, data: any) { return this.prisma.kpiTemplate.update({ where: { id }, data }); }
  async deleteKpi(id: string) { return this.prisma.kpiTemplate.delete({ where: { id } }); }

  /* ──── Reviews ──── */
  async findReviews(query: any) {
    const { cycleId, status, page = 1, pageSize = 20 } = query;
    const where: any = {};
    if (cycleId) where.cycleId = cycleId;
    if (status) where.status = status;
    const [items, total] = await Promise.all([
      this.prisma.performanceReview.findMany({ where, include: { cycle: true, scores: { include: { kpi: true } } }, skip: (page - 1) * pageSize, take: +pageSize, orderBy: { createdAt: 'desc' } }),
      this.prisma.performanceReview.count({ where }),
    ]);
    return { items, total };
  }
  async createReview(data: any) { return this.prisma.performanceReview.create({ data }); }
  async updateReview(id: string, data: any) { return this.prisma.performanceReview.update({ where: { id }, data }); }
  async deleteReview(id: string) { return this.prisma.performanceReview.delete({ where: { id } }); }

  /* ──── Scores ──── */
  async submitScores(reviewId: string, scores: { kpiId: string; selfScore?: number; mgrScore?: number; comment?: string }[]) {
    for (const s of scores) {
      await this.prisma.reviewScore.upsert({
        where: { reviewId_kpiId: { reviewId, kpiId: s.kpiId } },
        update: { selfScore: s.selfScore, mgrScore: s.mgrScore, comment: s.comment },
        create: { reviewId, kpiId: s.kpiId, selfScore: s.selfScore, mgrScore: s.mgrScore, comment: s.comment },
      });
    }
    return { success: true };
  }
}
