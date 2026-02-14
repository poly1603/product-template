import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';

@Injectable()
export class DocFolderService {
  constructor(private readonly prisma: PrismaService) {}
  async findByParent(parentId: string | null, ownerId: string) { return this.prisma.docFolder.findMany({ where: { parentId, ownerId }, orderBy: { sortOrder: 'asc' } }); }
  async create(data: { name: string; parentId?: string; ownerId: string }) { return this.prisma.docFolder.create({ data: data as any }); }
  async update(id: string, data: any) { return this.prisma.docFolder.update({ where: { id }, data }); }
  async remove(id: string) { await this.prisma.docFolder.delete({ where: { id } }); }
  async getTree(ownerId: string) { return this.prisma.docFolder.findMany({ where: { ownerId }, orderBy: { sortOrder: 'asc' } }); }
}