import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';
import { BusinessException } from '@product/core';

@Injectable()
export class DocumentService {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: { title: string; content?: string; folderId?: string; ownerId: string }) {
    return this.prisma.kbDocument.create({ data: { title: data.title, content: data.content || '', folderId: data.folderId, ownerId: data.ownerId, status: 'DRAFT' } });
  }

  async update(id: string, userId: string, data: { title?: string; content?: string; status?: string }) {
    const doc = await this.prisma.kbDocument.findUnique({ where: { id } });
    if (!doc) throw BusinessException.notFound('文档不存在');
    // 保存版本
    if (data.content !== undefined) {
      const versionCount = await this.prisma.documentVersion.count({ where: { documentId: id } });
      await this.prisma.documentVersion.create({ data: { documentId: id, version: versionCount + 1, content: doc.content, editedBy: userId } });
    }
    return this.prisma.kbDocument.update({ where: { id }, data: data as any });
  }

  async findByFolder(folderId: string | null, ownerId: string, query: { page?: number; pageSize?: number }) {
    const page = query.page || 1; const pageSize = query.pageSize || 20;
    const where: any = { ownerId, isDeleted: false }; if (folderId) where.folderId = folderId; else where.folderId = null;
    const [items, total] = await Promise.all([this.prisma.kbDocument.findMany({ where, orderBy: { updatedAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }), this.prisma.kbDocument.count({ where })]);
    return { items, total, page, pageSize };
  }

  async findById(id: string) {
    const doc = await this.prisma.kbDocument.findUnique({ where: { id }, include: { versions: { orderBy: { version: 'desc' }, take: 10 }, shares: true } });
    if (!doc || doc.isDeleted) throw BusinessException.notFound('文档不存在');
    return doc;
  }

  async softDelete(id: string) { return this.prisma.kbDocument.update({ where: { id }, data: { isDeleted: true, deletedAt: new Date() } }); }
  async restore(id: string) { return this.prisma.kbDocument.update({ where: { id }, data: { isDeleted: false, deletedAt: null } }); }
  async permanentDelete(id: string) { await this.prisma.kbDocument.delete({ where: { id } }); }

  async findDeleted(ownerId: string, query: { page?: number; pageSize?: number }) {
    const page = query.page || 1; const pageSize = query.pageSize || 20;
    const where: any = { ownerId, isDeleted: true };
    const [items, total] = await Promise.all([this.prisma.kbDocument.findMany({ where, orderBy: { deletedAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }), this.prisma.kbDocument.count({ where })]);
    return { items, total, page, pageSize };
  }

  async share(documentId: string, userId: string, permission: string) {
    return this.prisma.documentShare.upsert({ where: { documentId_userId: { documentId, userId } }, create: { documentId, userId, permission: permission as any }, update: { permission: permission as any } });
  }
}