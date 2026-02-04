import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UserGroupService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * 获取所有用户分组
   */
  async findAll() {
    if (!this.prisma.isConnected) return [];

    return this.prisma.userGroup.findMany({
      orderBy: { sortOrder: 'asc' },
      include: {
        _count: { select: { users: true } }
      }
    });
  }

  /**
   * 分页获取用户分组
   */
  async findAllPaged(page: number = 1, pageSize: number = 10, search?: string) {
    if (!this.prisma.isConnected) {
      return { items: [], total: 0, page, pageSize };
    }

    const where: any = {};
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { code: { contains: search } }
      ];
    }

    const [total, items] = await Promise.all([
      this.prisma.userGroup.count({ where }),
      this.prisma.userGroup.findMany({
        where,
        orderBy: { sortOrder: 'asc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          _count: { select: { users: true } }
        }
      })
    ]);

    return { items, total, page, pageSize };
  }

  /**
   * 根据ID获取分组
   */
  async findById(id: string) {
    if (!this.prisma.isConnected) return null;

    const group = await this.prisma.userGroup.findUnique({
      where: { id },
      include: {
        _count: { select: { users: true } }
      }
    });

    if (!group) throw new NotFoundException('分组不存在');
    return group;
  }

  /**
   * 根据编码获取分组
   */
  async findByCode(code: string) {
    if (!this.prisma.isConnected) return null;

    return this.prisma.userGroup.findUnique({
      where: { code }
    });
  }

  /**
   * 创建分组
   */
  async create(data: {
    name: string;
    code: string;
    description?: string;
    permissions?: string;
    sortOrder?: number;
    isDefault?: boolean;
    isEnabled?: boolean;
  }) {
    if (!this.prisma.isConnected) {
      throw new BadRequestException('数据库未连接');
    }

    // 检查编码是否重复
    const existing = await this.prisma.userGroup.findUnique({
      where: { code: data.code }
    });
    if (existing) {
      throw new BadRequestException('分组编码已存在');
    }

    // 如果设为默认，取消其他默认
    if (data.isDefault) {
      await this.prisma.userGroup.updateMany({
        where: { isDefault: true },
        data: { isDefault: false }
      });
    }

    return this.prisma.userGroup.create({ data });
  }

  /**
   * 更新分组
   */
  async update(id: string, data: {
    name?: string;
    code?: string;
    description?: string;
    permissions?: string;
    sortOrder?: number;
    isEnabled?: boolean;
    isDefault?: boolean;
  }) {
    if (!this.prisma.isConnected) {
      throw new BadRequestException('数据库未连接');
    }

    const group = await this.prisma.userGroup.findUnique({ where: { id } });
    if (!group) throw new NotFoundException('分组不存在');

    // 系统分组不能修改编码
    if (group.isSystem && data.code && data.code !== group.code) {
      throw new BadRequestException('系统分组不能修改编码');
    }

    // 检查编码是否重复
    if (data.code && data.code !== group.code) {
      const existing = await this.prisma.userGroup.findUnique({
        where: { code: data.code }
      });
      if (existing) {
        throw new BadRequestException('分组编码已存在');
      }
    }

    // 如果设为默认，取消其他默认
    if (data.isDefault) {
      await this.prisma.userGroup.updateMany({
        where: { isDefault: true, id: { not: id } },
        data: { isDefault: false }
      });
    }

    return this.prisma.userGroup.update({
      where: { id },
      data
    });
  }

  /**
   * 删除分组
   */
  async delete(id: string) {
    if (!this.prisma.isConnected) {
      throw new BadRequestException('数据库未连接');
    }

    const group = await this.prisma.userGroup.findUnique({
      where: { id },
      include: {
        _count: { select: { users: true } }
      }
    });

    if (!group) throw new NotFoundException('分组不存在');

    if (group.isSystem) {
      throw new BadRequestException('系统分组不能删除');
    }

    if (group._count.users > 0) {
      throw new BadRequestException('该分组下存在用户，无法删除');
    }

    await this.prisma.userGroup.delete({ where: { id } });
    return { success: true };
  }
}
