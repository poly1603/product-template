import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';
import { BusinessException } from '@product/core';

@Injectable()
export class OrganizationService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    if (!this.prisma.isConnected) return [];
    const orgs = await this.prisma.organization.findMany({
      orderBy: [{ level: 'asc' }, { sortOrder: 'asc' }],
      include: {
        leaderUser: { select: { id: true, name: true, email: true, avatar: true } },
        _count: { select: { users: true, children: true } },
      },
    });
    return this.buildTree(orgs);
  }

  async findAllFlat() {
    if (!this.prisma.isConnected) return [];
    return this.prisma.organization.findMany({
      orderBy: [{ level: 'asc' }, { sortOrder: 'asc' }],
      include: { _count: { select: { users: true } } },
    });
  }

  async findById(id: string) {
    if (!this.prisma.isConnected) return null;
    const org = await this.prisma.organization.findUnique({
      where: { id },
      include: {
        parent: true, children: true,
        leaderUser: { select: { id: true, name: true, email: true, avatar: true } },
        _count: { select: { users: true } },
      },
    });
    if (!org) throw BusinessException.notFound('组织不存在');
    return org;
  }

  private async generateUniqueCode(): Promise<string> {
    const today = new Date();
    const dateStr = today.getFullYear().toString() +
      String(today.getMonth() + 1).padStart(2, '0') +
      String(today.getDate()).padStart(2, '0');
    const prefix = `ORG${dateStr}`;
    const lastOrg = await this.prisma.organization.findFirst({
      where: { code: { startsWith: prefix } },
      orderBy: { code: 'desc' },
      select: { code: true },
    });
    let nextNum = 1;
    if (lastOrg?.code) {
      const num = parseInt(lastOrg.code.slice(prefix.length), 10);
      if (!isNaN(num)) nextNum = num + 1;
    }
    const code = `${prefix}${String(nextNum).padStart(4, '0')}`;
    const existing = await this.prisma.organization.findUnique({ where: { code } });
    if (existing) {
      for (let i = nextNum + 1; i < nextNum + 1000; i++) {
        const tryCode = `${prefix}${String(i).padStart(4, '0')}`;
        const exists = await this.prisma.organization.findUnique({ where: { code: tryCode } });
        if (!exists) return tryCode;
      }
      throw BusinessException.badRequest('无法生成唯一编码');
    }
    return code;
  }

  async create(data: { name: string; code?: string; parentId?: string; leader?: string; leaderId?: string; phone?: string; description?: string; sortOrder?: number }) {
    if (!this.prisma.isConnected) throw BusinessException.badRequest('数据库未连接');
    let finalCode = data.code;
    if (!finalCode) {
      finalCode = await this.generateUniqueCode();
    } else {
      const existing = await this.prisma.organization.findUnique({ where: { code: finalCode } });
      if (existing) throw BusinessException.conflict('组织编码已存在');
    }
    let level = 1;
    let path = '';
    if (data.parentId) {
      const parent = await this.prisma.organization.findUnique({ where: { id: data.parentId } });
      if (!parent) throw BusinessException.notFound('父级组织不存在');
      level = parent.level + 1;
      path = parent.path ? `${parent.path}/${data.parentId}` : `/${data.parentId}`;
    }
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        return await this.prisma.organization.create({
          data: { name: data.name, code: finalCode, parentId: data.parentId, leader: data.leader, leaderId: data.leaderId, phone: data.phone, description: data.description, sortOrder: data.sortOrder, level, path },
        });
      } catch (e: any) {
        if (e?.code === 'P2002' && e?.meta?.target?.includes('code')) {
          finalCode = await this.generateUniqueCode();
          continue;
        }
        throw e;
      }
    }
    throw BusinessException.badRequest('生成编码冲突，请稍后重试');
  }

  async update(id: string, data: { name?: string; code?: string; parentId?: string; leader?: string; leaderId?: string | null; phone?: string; description?: string; sortOrder?: number; isEnabled?: boolean }) {
    if (!this.prisma.isConnected) throw BusinessException.badRequest('数据库未连接');
    const org = await this.prisma.organization.findUnique({ where: { id } });
    if (!org) throw BusinessException.notFound('组织不存在');
    if (data.code && data.code !== org.code) {
      const existing = await this.prisma.organization.findUnique({ where: { code: data.code } });
      if (existing) throw BusinessException.conflict('组织编码已存在');
    }
    if (data.parentId === id) throw BusinessException.badRequest('不能将自己设为父级组织');
    const updateData: any = { ...data };
    if (data.parentId !== undefined && data.parentId !== org.parentId) {
      if (data.parentId) {
        const parent = await this.prisma.organization.findUnique({ where: { id: data.parentId } });
        if (!parent) throw BusinessException.notFound('父级组织不存在');
        if (parent.path?.includes(id)) throw BusinessException.badRequest('不能将子级组织设为父级');
        updateData.level = parent.level + 1;
        updateData.path = parent.path ? `${parent.path}/${data.parentId}` : `/${data.parentId}`;
      } else {
        updateData.level = 1;
        updateData.path = '';
      }
    }
    return this.prisma.organization.update({ where: { id }, data: updateData });
  }

  async getDeleteInfo(id: string) {
    if (!this.prisma.isConnected) return { childrenCount: 0, usersCount: 0 };
    const org = await this.prisma.organization.findUnique({ where: { id } });
    if (!org) throw BusinessException.notFound('组织不存在');
    const allChildren = await this.prisma.organization.findMany({ where: { path: { contains: id } }, select: { id: true } });
    const orgIds = [id, ...allChildren.map((c: any) => c.id)];
    const usersCount = await this.prisma.user.count({ where: { organizationId: { in: orgIds } } });
    return { childrenCount: allChildren.length, usersCount };
  }

  async delete(id: string) {
    if (!this.prisma.isConnected) throw BusinessException.badRequest('数据库未连接');
    const org = await this.prisma.organization.findUnique({ where: { id } });
    if (!org) throw BusinessException.notFound('组织不存在');
    await this.deleteRecursive(id);
    return { success: true };
  }

  private async deleteRecursive(id: string): Promise<void> {
    const children = await this.prisma.organization.findMany({ where: { parentId: id }, select: { id: true } });
    for (const c of children) await this.deleteRecursive(c.id);
    const current = await this.prisma.organization.findUnique({ where: { id }, include: { _count: { select: { users: true } } } });
    if (!current) return;
    if (current._count.users > 0) throw BusinessException.badRequest('该组织下存在用户，无法删除');
    await this.prisma.organization.delete({ where: { id } });
  }

  private buildTree(orgs: any[]): any[] {
    const map = new Map<string, any>();
    const roots: any[] = [];
    for (const org of orgs) map.set(org.id, { ...org, children: [] });
    for (const org of orgs) {
      const node = map.get(org.id);
      if (org.parentId && map.has(org.parentId)) map.get(org.parentId).children.push(node);
      else roots.push(node);
    }
    return roots;
  }
}
