import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';
import { BusinessException } from '@product/core';

@Injectable()
export class UserGroupService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    if (!this.prisma.isConnected) return [];
    return this.prisma.userGroup.findMany({
      orderBy: { sortOrder: 'asc' },
      include: { _count: { select: { users: true } } },
    });
  }

  async findAllPaged(page = 1, pageSize = 10, search?: string) {
    if (!this.prisma.isConnected) return { items: [], total: 0, page, pageSize };
    const where: any = {};
    if (search) {
      where.OR = [{ name: { contains: search } }, { code: { contains: search } }];
    }
    const [total, items] = await Promise.all([
      this.prisma.userGroup.count({ where }),
      this.prisma.userGroup.findMany({
        where, orderBy: { sortOrder: 'asc' }, skip: (page - 1) * pageSize, take: pageSize,
        include: { _count: { select: { users: true } } },
      }),
    ]);
    return { items, total, page, pageSize };
  }

  async findById(id: string) {
    if (!this.prisma.isConnected) return null;
    const group = await this.prisma.userGroup.findUnique({
      where: { id }, include: { _count: { select: { users: true } } },
    });
    if (!group) throw BusinessException.notFound('分组不存在');
    return group;
  }

  async findByCode(code: string) {
    if (!this.prisma.isConnected) return null;
    return this.prisma.userGroup.findUnique({ where: { code } });
  }

  async create(data: { name: string; code: string; description?: string; permissions?: string; sortOrder?: number; isDefault?: boolean; isEnabled?: boolean }) {
    if (!this.prisma.isConnected) throw BusinessException.badRequest('数据库未连接');
    const existing = await this.prisma.userGroup.findUnique({ where: { code: data.code } });
    if (existing) throw BusinessException.conflict('分组编码已存在');
    if (data.isDefault) {
      await this.prisma.userGroup.updateMany({ where: { isDefault: true }, data: { isDefault: false } });
    }
    return this.prisma.userGroup.create({ data });
  }

  async update(id: string, data: { name?: string; code?: string; description?: string; permissions?: string; sortOrder?: number; isEnabled?: boolean; isDefault?: boolean }) {
    if (!this.prisma.isConnected) throw BusinessException.badRequest('数据库未连接');
    const group = await this.prisma.userGroup.findUnique({ where: { id } });
    if (!group) throw BusinessException.notFound('分组不存在');
    if (group.isSystem && data.code && data.code !== group.code) throw BusinessException.badRequest('系统分组不能修改编码');
    if (data.code && data.code !== group.code) {
      const existing = await this.prisma.userGroup.findUnique({ where: { code: data.code } });
      if (existing) throw BusinessException.conflict('分组编码已存在');
    }
    if (data.isDefault) {
      await this.prisma.userGroup.updateMany({ where: { isDefault: true, id: { not: id } }, data: { isDefault: false } });
    }
    return this.prisma.userGroup.update({ where: { id }, data });
  }

  async delete(id: string) {
    if (!this.prisma.isConnected) throw BusinessException.badRequest('数据库未连接');
    const group = await this.prisma.userGroup.findUnique({ where: { id }, include: { _count: { select: { users: true } } } });
    if (!group) throw BusinessException.notFound('分组不存在');
    if (group.isSystem) throw BusinessException.badRequest('系统分组不能删除');
    if (group._count.users > 0) throw BusinessException.badRequest('该分组下存在用户，无法删除');
    await this.prisma.userGroup.delete({ where: { id } });
    return { success: true };
  }
}
