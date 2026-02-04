import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class OrganizationService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * 获取所有组织（树形结构）
   */
  async findAll() {
    if (!this.prisma.isConnected) return [];

    const orgs = await this.prisma.organization.findMany({
      orderBy: [{ level: 'asc' }, { sortOrder: 'asc' }],
      include: {
        _count: { select: { users: true, children: true } }
      }
    });

    // 构建树形结构
    return this.buildTree(orgs);
  }

  /**
   * 获取组织列表（扁平）
   */
  async findAllFlat() {
    if (!this.prisma.isConnected) return [];

    return this.prisma.organization.findMany({
      orderBy: [{ level: 'asc' }, { sortOrder: 'asc' }],
      include: {
        _count: { select: { users: true } }
      }
    });
  }

  /**
   * 根据ID获取组织
   */
  async findById(id: string) {
    if (!this.prisma.isConnected) return null;

    const org = await this.prisma.organization.findUnique({
      where: { id },
      include: {
        parent: true,
        children: true,
        _count: { select: { users: true } }
      }
    });

    if (!org) throw new NotFoundException('组织不存在');
    return org;
  }

  /**
   * 生成唯一组织编码
   * 格式: ORG + 日期(YYYYMMDD) + 序列号(4位) 例如: ORG202602040001
   */
  private async generateUniqueCode(): Promise<string> {
    const today = new Date();
    const dateStr = today.getFullYear().toString() +
      String(today.getMonth() + 1).padStart(2, '0') +
      String(today.getDate()).padStart(2, '0');
    
    const prefix = `ORG${dateStr}`;
    
    // 获取今天的最大编码
    const lastOrg = await this.prisma.organization.findFirst({
      where: { code: { startsWith: prefix } },
      orderBy: { code: 'desc' },
      select: { code: true }
    });

    let nextNum = 1;
    if (lastOrg?.code) {
      const numPart = lastOrg.code.slice(prefix.length);
      const num = parseInt(numPart, 10);
      if (!isNaN(num)) {
        nextNum = num + 1;
      }
    }

    // 生成新编码
    const code = `${prefix}${String(nextNum).padStart(4, '0')}`;
    
    // 确保唯一性
    const existing = await this.prisma.organization.findUnique({ where: { code } });
    if (existing) {
      for (let i = nextNum + 1; i < nextNum + 1000; i++) {
        const tryCode = `${prefix}${String(i).padStart(4, '0')}`;
        const exists = await this.prisma.organization.findUnique({ where: { code: tryCode } });
        if (!exists) return tryCode;
      }
      throw new BadRequestException('无法生成唯一编码');
    }

    return code;
  }

  /**
   * 创建组织
   */
  async create(data: {
    name: string;
    code?: string;
    parentId?: string;
    leader?: string;
    phone?: string;
    description?: string;
    sortOrder?: number;
  }) {
    if (!this.prisma.isConnected) {
      throw new BadRequestException('数据库未连接');
    }

    // 自动生成编码或检查编码是否重复
    let finalCode = data.code;
    if (!finalCode) {
      finalCode = await this.generateUniqueCode();
    } else {
      const existing = await this.prisma.organization.findUnique({
        where: { code: finalCode }
      });
      if (existing) {
        throw new BadRequestException('组织编码已存在');
      }
    }

    // 计算层级和路径
    let level = 1;
    let path = '';

    if (data.parentId) {
      const parent = await this.prisma.organization.findUnique({
        where: { id: data.parentId }
      });
      if (!parent) {
        throw new BadRequestException('父级组织不存在');
      }
      level = parent.level + 1;
      path = parent.path ? `${parent.path}/${data.parentId}` : `/${data.parentId}`;
    }

    // 写入数据库（处理并发下可能的唯一键冲突，最多重试 5 次）
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        return await this.prisma.organization.create({
          data: {
            name: data.name,
            code: finalCode,
            parentId: data.parentId,
            leader: data.leader,
            phone: data.phone,
            description: data.description,
            sortOrder: data.sortOrder,
            level,
            path
          }
        });
      } catch (e: any) {
        // P2002: Unique constraint failed
        if (e?.code === 'P2002' && e?.meta?.target?.includes('code')) {
          finalCode = await this.generateUniqueCode();
          continue;
        }
        throw e;
      }
    }
    throw new BadRequestException('生成编码冲突，请稍后重试');
  }

  /**
   * 更新组织
   */
  async update(id: string, data: {
    name?: string;
    code?: string;
    parentId?: string;
    leader?: string;
    phone?: string;
    description?: string;
    sortOrder?: number;
    isEnabled?: boolean;
  }) {
    if (!this.prisma.isConnected) {
      throw new BadRequestException('数据库未连接');
    }

    const org = await this.prisma.organization.findUnique({ where: { id } });
    if (!org) throw new NotFoundException('组织不存在');

    // 检查编码是否重复
    if (data.code && data.code !== org.code) {
      const existing = await this.prisma.organization.findUnique({
        where: { code: data.code }
      });
      if (existing) {
        throw new BadRequestException('组织编码已存在');
      }
    }

    // 不能将自己设为父级
    if (data.parentId === id) {
      throw new BadRequestException('不能将自己设为父级组织');
    }

    // 计算新的层级和路径
    let updateData: any = { ...data };

    if (data.parentId !== undefined && data.parentId !== org.parentId) {
      if (data.parentId) {
        const parent = await this.prisma.organization.findUnique({
          where: { id: data.parentId }
        });
        if (!parent) {
          throw new BadRequestException('父级组织不存在');
        }
        // 不能设置子级为父级
        if (parent.path?.includes(id)) {
          throw new BadRequestException('不能将子级组织设为父级');
        }
        updateData.level = parent.level + 1;
        updateData.path = parent.path ? `${parent.path}/${data.parentId}` : `/${data.parentId}`;
      } else {
        updateData.level = 1;
        updateData.path = '';
      }
    }

    return this.prisma.organization.update({
      where: { id },
      data: updateData
    });
  }

  /**
   * 删除组织
   */
  /**
   * 获取组织及其子组织信息（用于删除前确认）
   */
  async getDeleteInfo(id: string) {
    if (!this.prisma.isConnected) {
      return { childrenCount: 0, usersCount: 0 };
    }

    const org = await this.prisma.organization.findUnique({ where: { id } });
    if (!org) throw new NotFoundException('组织不存在');

    // 统计所有子组织数量
    const allChildren = await this.prisma.organization.findMany({
      where: { path: { contains: id } },
      select: { id: true }
    });

    // 统计该组织及子组织下的用户数
    const orgIds = [id, ...allChildren.map(c => c.id)];
    const usersCount = await this.prisma.user.count({
      where: { organizationId: { in: orgIds } }
    });

    return {
      childrenCount: allChildren.length,
      usersCount
    };
  }

  async delete(id: string) {
    if (!this.prisma.isConnected) {
      throw new BadRequestException('数据库未连接');
    }

    const org = await this.prisma.organization.findUnique({ where: { id } });
    if (!org) throw new NotFoundException('组织不存在');

    await this.deleteRecursive(id);
    return { success: true };
  }

  /**
   * 递归删除组织（先删子节点，再删自己）。
   * 仍然会阻止删除包含用户的组织。
   */
  private async deleteRecursive(id: string): Promise<void> {
    // 删除所有子组织
    const children = await this.prisma.organization.findMany({
      where: { parentId: id },
      select: { id: true }
    });

    for (const c of children) {
      await this.deleteRecursive(c.id);
    }

    // 检查是否包含用户
    const current = await this.prisma.organization.findUnique({
      where: { id },
      include: { _count: { select: { users: true } } }
    });

    if (!current) return;

    if (current._count.users > 0) {
      throw new BadRequestException('该组织下存在用户，无法删除');
    }

    // 删除当前组织
    await this.prisma.organization.delete({ where: { id } });
  }

  /**
   * 构建树形结构
   */
  private buildTree(orgs: any[]): any[] {
    const map = new Map<string, any>();
    const roots: any[] = [];

    // 先将所有节点存入 map
    for (const org of orgs) {
      map.set(org.id, { ...org, children: [] });
    }

    // 构建树
    for (const org of orgs) {
      const node = map.get(org.id);
      if (org.parentId && map.has(org.parentId)) {
        map.get(org.parentId).children.push(node);
      } else {
        roots.push(node);
      }
    }

    return roots;
  }
}
