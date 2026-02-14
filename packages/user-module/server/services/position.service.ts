import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';
import { BusinessException } from '@product/core';

@Injectable()
export class PositionService {
  constructor(private readonly prisma: PrismaService) {}

  // ===== 树形查询 =====

  async findAll(search?: string) {
    if (!this.prisma.isConnected) return [];
    const where: any = {};
    if (search) {
      where.OR = [{ name: { contains: search } }, { code: { contains: search } }];
    }
    const positions = await this.prisma.position.findMany({
      where,
      orderBy: [{ level: 'asc' }, { sortOrder: 'asc' }],
      include: { _count: { select: { users: true, children: true } } },
    });
    if (search) return positions; // flat when searching
    return this.buildTree(positions);
  }

  async findAllFlat() {
    if (!this.prisma.isConnected) return [];
    return this.prisma.position.findMany({
      orderBy: [{ level: 'asc' }, { sortOrder: 'asc' }],
      include: { _count: { select: { users: true } } },
    });
  }

  async findById(id: string) {
    if (!this.prisma.isConnected) return null;
    const position = await this.prisma.position.findUnique({
      where: { id },
      include: {
        parent: true,
        children: { orderBy: { sortOrder: 'asc' } },
        _count: { select: { users: true } },
      },
    });
    if (!position) throw BusinessException.notFound('岗位不存在');
    return position;
  }

  // ===== 统计 =====

  async getStats() {
    if (!this.prisma.isConnected) return { total: 0, enabled: 0, assignedUsers: 0 };
    const [total, enabled, assignedUsers] = await Promise.all([
      this.prisma.position.count(),
      this.prisma.position.count({ where: { isEnabled: true } }),
      this.prisma.userPosition.groupBy({ by: ['userId'] }).then((r: any[]) => r.length),
    ]);
    return { total, enabled, assignedUsers };
  }

  // ===== 创建 =====

  async create(data: {
    name: string;
    code: string;
    parentId?: string;
    description?: string;
    sortOrder?: number;
    grade?: number;
  }) {
    if (!this.prisma.isConnected) throw BusinessException.badRequest('数据库未连接');
    const existing = await this.prisma.position.findUnique({ where: { code: data.code } });
    if (existing) throw BusinessException.conflict('岗位编码已存在');

    let level = 1;
    let path = '';
    if (data.parentId) {
      const parent = await this.prisma.position.findUnique({ where: { id: data.parentId } });
      if (!parent) throw BusinessException.notFound('上级岗位不存在');
      level = parent.level + 1;
      path = parent.path ? `${parent.path}/${data.parentId}` : `/${data.parentId}`;
    }

    return this.prisma.position.create({
      data: {
        name: data.name,
        code: data.code,
        parentId: data.parentId,
        description: data.description,
        sortOrder: data.sortOrder ?? 0,
        grade: data.grade ?? 0,
        level,
        path,
      },
    });
  }

  // ===== 更新 =====

  async update(
    id: string,
    data: {
      name?: string;
      code?: string;
      parentId?: string;
      description?: string;
      sortOrder?: number;
      grade?: number;
      isEnabled?: boolean;
    },
  ) {
    if (!this.prisma.isConnected) throw BusinessException.badRequest('数据库未连接');
    const position = await this.prisma.position.findUnique({ where: { id } });
    if (!position) throw BusinessException.notFound('岗位不存在');

    if (data.code && data.code !== position.code) {
      const existing = await this.prisma.position.findUnique({ where: { code: data.code } });
      if (existing) throw BusinessException.conflict('岗位编码已存在');
    }

    if (data.parentId === id) throw BusinessException.badRequest('不能将自己设为上级岗位');

    const updateData: any = { ...data };

    if (data.parentId !== undefined && data.parentId !== position.parentId) {
      if (data.parentId) {
        const parent = await this.prisma.position.findUnique({ where: { id: data.parentId } });
        if (!parent) throw BusinessException.notFound('上级岗位不存在');
        if (parent.path?.includes(id)) throw BusinessException.badRequest('不能将下级岗位设为上级');
        updateData.level = parent.level + 1;
        updateData.path = parent.path ? `${parent.path}/${data.parentId}` : `/${data.parentId}`;
      } else {
        updateData.level = 1;
        updateData.path = '';
      }
    }

    return this.prisma.position.update({ where: { id }, data: updateData });
  }

  // ===== 删除 =====

  async getDeleteInfo(id: string) {
    if (!this.prisma.isConnected) return { childrenCount: 0, usersCount: 0 };
    const position = await this.prisma.position.findUnique({ where: { id } });
    if (!position) throw BusinessException.notFound('岗位不存在');
    const allChildren = await this.prisma.position.findMany({
      where: { path: { contains: id } },
      select: { id: true },
    });
    const positionIds = [id, ...allChildren.map((c: any) => c.id)];
    const usersCount = await this.prisma.userPosition.count({
      where: { positionId: { in: positionIds } },
    });
    return { childrenCount: allChildren.length, usersCount };
  }

  async delete(id: string) {
    if (!this.prisma.isConnected) throw BusinessException.badRequest('数据库未连接');
    const position = await this.prisma.position.findUnique({ where: { id } });
    if (!position) throw BusinessException.notFound('岗位不存在');
    await this.deleteRecursive(id);
    return { success: true };
  }

  private async deleteRecursive(id: string): Promise<void> {
    const children = await this.prisma.position.findMany({
      where: { parentId: id },
      select: { id: true },
    });
    for (const c of children) await this.deleteRecursive(c.id);

    // Remove all user-position associations
    await this.prisma.userPosition.deleteMany({ where: { positionId: id } });
    await this.prisma.position.delete({ where: { id } });
  }

  // ===== 用户分配 =====

  async getPositionUsers(positionId: string) {
    if (!this.prisma.isConnected) return [];
    const position = await this.prisma.position.findUnique({ where: { id: positionId } });
    if (!position) throw BusinessException.notFound('岗位不存在');
    return this.prisma.userPosition.findMany({
      where: { positionId },
      include: {
        user: {
          select: {
            id: true, email: true, name: true, avatar: true,
            organization: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async assignUser(positionId: string, userId: string, isPrimary = false) {
    if (!this.prisma.isConnected) throw BusinessException.badRequest('数据库未连接');
    const position = await this.prisma.position.findUnique({ where: { id: positionId } });
    if (!position) throw BusinessException.notFound('岗位不存在');
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw BusinessException.notFound('用户不存在');

    const existing = await this.prisma.userPosition.findUnique({
      where: { userId_positionId: { userId, positionId } },
    });
    if (existing) throw BusinessException.conflict('该用户已分配此岗位');

    if (isPrimary) {
      // Unset other primary positions for this user
      await this.prisma.userPosition.updateMany({
        where: { userId, isPrimary: true },
        data: { isPrimary: false },
      });
    }

    return this.prisma.userPosition.create({
      data: { userId, positionId, isPrimary },
    });
  }

  async removeUser(positionId: string, userId: string) {
    if (!this.prisma.isConnected) throw BusinessException.badRequest('数据库未连接');
    const existing = await this.prisma.userPosition.findUnique({
      where: { userId_positionId: { userId, positionId } },
    });
    if (!existing) throw BusinessException.notFound('该用户未分配此岗位');
    await this.prisma.userPosition.delete({
      where: { userId_positionId: { userId, positionId } },
    });
    return { success: true };
  }

  async setUserPositions(userId: string, positionIds: string[], primaryPositionId?: string) {
    if (!this.prisma.isConnected) throw BusinessException.badRequest('数据库未连接');
    // Delete all existing
    await this.prisma.userPosition.deleteMany({ where: { userId } });
    // Create new
    if (positionIds.length > 0) {
      await this.prisma.userPosition.createMany({
        data: positionIds.map((positionId) => ({
          userId,
          positionId,
          isPrimary: positionId === primaryPositionId,
        })),
      });
    }
  }

  // ===== 辅助方法 =====

  private buildTree(positions: any[]): any[] {
    const map = new Map<string, any>();
    const roots: any[] = [];
    for (const p of positions) map.set(p.id, { ...p, children: [] });
    for (const p of positions) {
      const node = map.get(p.id);
      if (p.parentId && map.has(p.parentId)) map.get(p.parentId).children.push(node);
      else roots.push(node);
    }
    return roots;
  }
}
