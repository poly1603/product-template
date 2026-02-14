import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';

@Injectable()
export class AddressBookService {
  constructor(private readonly prisma: PrismaService) {}

  // ── 外部联系人 ──
  async findContacts(ownerId: string, query: { keyword?: string; groupId?: string; page?: number; pageSize?: number }) {
    const page = query.page || 1; const pageSize = query.pageSize || 20;
    const where: any = { ownerId };
    if (query.keyword) where.OR = [{ name: { contains: query.keyword } }, { company: { contains: query.keyword } }, { phone: { contains: query.keyword } }];
    if (query.groupId) where.groups = { some: { groupId: query.groupId } };
    const [items, total] = await Promise.all([
      this.prisma.externalContact.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
      this.prisma.externalContact.count({ where }),
    ]);
    return { items, total, page, pageSize };
  }
  async createContact(data: { name: string; company?: string; phone?: string; email?: string; address?: string; remark?: string; ownerId: string }) {
    return this.prisma.externalContact.create({ data: data as any });
  }
  async updateContact(id: string, data: any) { return this.prisma.externalContact.update({ where: { id }, data }); }
  async deleteContact(id: string) { await this.prisma.externalContact.delete({ where: { id } }); }

  // ── 分组 ──
  async findGroups(ownerId: string) { return this.prisma.contactGroup.findMany({ where: { ownerId }, include: { _count: { select: { members: true } } }, orderBy: { createdAt: 'desc' } }); }
  async createGroup(data: { name: string; ownerId: string }) { return this.prisma.contactGroup.create({ data }); }
  async updateGroup(id: string, data: any) { return this.prisma.contactGroup.update({ where: { id }, data }); }
  async deleteGroup(id: string) { await this.prisma.contactGroup.delete({ where: { id } }); }

  async addToGroup(groupId: string, contactId: string) {
    return this.prisma.contactGroupMember.create({ data: { groupId, contactId } });
  }
  async removeFromGroup(groupId: string, contactId: string) {
    await this.prisma.contactGroupMember.deleteMany({ where: { groupId, contactId } });
  }
}
