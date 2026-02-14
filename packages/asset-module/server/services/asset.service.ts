import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';
import { BusinessException } from '@product/core';

@Injectable()
export class AssetService {
  constructor(private readonly prisma: PrismaService) {}

  // ── 分类 ──
  async findAllCategories() { return this.prisma.assetCategory.findMany({ orderBy: { sortOrder: 'asc' } }); }
  async createCategory(data: { name: string; code: string; parentId?: string }) { return this.prisma.assetCategory.create({ data: data as any }); }
  async updateCategory(id: string, data: any) { return this.prisma.assetCategory.update({ where: { id }, data }); }
  async deleteCategory(id: string) { await this.prisma.assetCategory.delete({ where: { id } }); }

  // ── 资产 ──
  async create(data: { code: string; name: string; categoryId: string; brand?: string; modelName?: string; serialNumber?: string; purchaseDate?: string; purchasePrice?: number; location?: string }) {
    return this.prisma.asset.create({ data: { ...data, purchaseDate: data.purchaseDate ? new Date(data.purchaseDate) : undefined } as any });
  }

  async findAll(query: { status?: string; categoryId?: string; keyword?: string; page?: number; pageSize?: number }) {
    const page = query.page || 1; const pageSize = query.pageSize || 20;
    const where: any = {};
    if (query.status) where.status = query.status;
    if (query.categoryId) where.categoryId = query.categoryId;
    if (query.keyword) where.OR = [{ name: { contains: query.keyword } }, { code: { contains: query.keyword } }];
    const [items, total] = await Promise.all([
      this.prisma.asset.findMany({ where, include: { category: true }, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
      this.prisma.asset.count({ where }),
    ]);
    return { items, total, page, pageSize };
  }

  async findById(id: string) {
    const a = await this.prisma.asset.findUnique({ where: { id }, include: { category: true, allocations: { orderBy: { createdAt: 'desc' }, take: 20 }, maintenances: { orderBy: { createdAt: 'desc' }, take: 10 } } });
    if (!a) throw BusinessException.notFound('资产不存在');
    return a;
  }

  async update(id: string, data: any) { return this.prisma.asset.update({ where: { id }, data }); }
  async remove(id: string) { await this.prisma.asset.delete({ where: { id } }); }

  // ── 领用/归还 ──
  async allocate(assetId: string, data: { type: string; toUserId?: string; fromUserId?: string; operatorId: string; remark?: string }) {
    const asset = await this.prisma.asset.findUnique({ where: { id: assetId } });
    if (!asset) throw BusinessException.notFound('资产不存在');
    await this.prisma.assetAllocation.create({ data: { assetId, type: data.type as any, toUserId: data.toUserId, fromUserId: data.fromUserId, operatorId: data.operatorId, remark: data.remark } });
    const status = data.type === 'RETURN' ? 'IDLE' : 'IN_USE';
    const currentUserId = data.type === 'RETURN' ? null : (data.toUserId || null);
    return this.prisma.asset.update({ where: { id: assetId }, data: { status, currentUserId } });
  }

  async getAllocations(assetId: string) { return this.prisma.assetAllocation.findMany({ where: { assetId }, orderBy: { createdAt: 'desc' } }); }

  async findAllAllocations(query: { page?: number; pageSize?: number }) {
    const page = query.page || 1; const pageSize = query.pageSize || 20;
    const [items, total] = await Promise.all([
      this.prisma.assetAllocation.findMany({ include: { asset: true }, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
      this.prisma.assetAllocation.count(),
    ]);
    return { items, total, page, pageSize };
  }

  async returnByAllocation(allocationId: string, operatorId: string) {
    const alloc = await this.prisma.assetAllocation.findUnique({ where: { id: allocationId } });
    if (!alloc) throw BusinessException.notFound('记录不存在');
    return this.allocate(alloc.assetId, { type: 'RETURN', fromUserId: alloc.toUserId || undefined, operatorId });
  }

  // ── 维保 ──
  async addMaintenance(assetId: string, data: { type: string; description?: string; cost?: number; startDate: string; endDate?: string }) {
    await this.prisma.asset.update({ where: { id: assetId }, data: { status: 'MAINTENANCE' } });
    return this.prisma.assetMaintenance.create({ data: { assetId, type: data.type, description: data.description, cost: data.cost, startDate: new Date(data.startDate), endDate: data.endDate ? new Date(data.endDate) : undefined } });
  }
}
