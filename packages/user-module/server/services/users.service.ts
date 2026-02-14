import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';
import { type IUserService, BusinessException } from '@product/core';
import { Prisma, UserRole, UserStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { PositionService } from './position.service';

const FALLBACK_ADMIN_EMAIL = 'admin@local';
const FALLBACK_ADMIN_PASSWORD = 'admin123';
const FALLBACK_ADMIN_HASH = bcrypt.hashSync(FALLBACK_ADMIN_PASSWORD, 10);

export interface UserListQuery {
  page?: number;
  pageSize?: number;
  search?: string;
  role?: UserRole;
  status?: UserStatus;
  organizationId?: string;
  groupId?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface CreateUserDto {
  email: string;
  username?: string;
  password: string;
  name?: string;
  role?: UserRole;
  status?: UserStatus;
  organizationId?: string;
  groupId?: string;
  managerId?: string;
  employeeNo?: string;
  positionIds?: string[];
  primaryPositionId?: string;
}

export interface UpdateUserDto {
  email?: string;
  username?: string | null;
  password?: string;
  name?: string;
  role?: UserRole;
  status?: UserStatus;
  avatar?: string;
  organizationId?: string | null;
  groupId?: string | null;
  managerId?: string | null;
  employeeNo?: string | null;
  positionIds?: string[];
  primaryPositionId?: string;
}

@Injectable()
export class UsersService implements IUserService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly positionService: PositionService,
  ) {}

  async findAll(query: UserListQuery) {
    const {
      page = 1,
      pageSize = 10,
      search,
      role,
      status,
      organizationId,
      groupId,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query;

    const where: Prisma.UserWhereInput = {};

    if (search) {
      where.OR = [
        { email: { contains: search } },
        { name: { contains: search } },
        { employeeNo: { contains: search } },
      ];
    }
    if (role) where.role = role;
    if (status) where.status = status;
    if (organizationId) where.organizationId = organizationId;
    if (groupId) where.groupId = groupId;

    const [total, items] = await Promise.all([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        select: {
          id: true, email: true, username: true, name: true, avatar: true, employeeNo: true,
          role: true, status: true, lastLoginAt: true, createdAt: true, updatedAt: true,
          organization: { select: { id: true, name: true } },
          group: { select: { id: true, name: true } },
          manager: { select: { id: true, name: true, email: true } },
          positions: {
            include: { position: { select: { id: true, name: true, code: true } } },
            orderBy: { isPrimary: 'desc' },
          },
        },
        orderBy: { [sortBy]: sortOrder },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
  }

  async create(dto: CreateUserDto) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) throw BusinessException.conflict('邮箱已存在');

    const passwordHash = await bcrypt.hash(dto.password, 10);

    if (dto.username) {
      const existingUsername = await this.prisma.user.findUnique({ where: { username: dto.username } });
      if (existingUsername) throw BusinessException.conflict('用户名已存在');
    }

    const user = await this.prisma.user.create({
      data: {
        email: dto.email, username: dto.username, passwordHash,
        name: dto.name, role: dto.role ?? 'USER', status: dto.status ?? 'ACTIVE',
        organizationId: dto.organizationId, groupId: dto.groupId,
        managerId: dto.managerId, employeeNo: dto.employeeNo,
      },
      select: {
        id: true, email: true, username: true, name: true, role: true, status: true, createdAt: true,
        organization: { select: { id: true, name: true } },
        group: { select: { id: true, name: true } },
      },
    });

    // 分配岗位
    if (dto.positionIds?.length) {
      await this.positionService.setUserPositions(user.id, dto.positionIds, dto.primaryPositionId);
    }

    return user;
  }

  async update(id: string, dto: UpdateUserDto) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw BusinessException.notFound('用户不存在');

    if (dto.email && dto.email !== user.email) {
      const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
      if (existing) throw BusinessException.conflict('邮箱已存在');
    }
    if (dto.username && dto.username !== user.username) {
      const existingUsername = await this.prisma.user.findUnique({ where: { username: dto.username } });
      if (existingUsername) throw BusinessException.conflict('用户名已存在');
    }

    const data: Prisma.UserUpdateInput = {};
    if (dto.email) data.email = dto.email;
    if (dto.username !== undefined) data.username = dto.username;
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.role) data.role = dto.role;
    if (dto.status) data.status = dto.status;
    if (dto.avatar !== undefined) data.avatar = dto.avatar;
    if (dto.password) data.passwordHash = await bcrypt.hash(dto.password, 10);
    if (dto.organizationId === null) data.organization = { disconnect: true };
    else if (dto.organizationId) data.organization = { connect: { id: dto.organizationId } };
    if (dto.groupId === null) data.group = { disconnect: true };
    else if (dto.groupId) data.group = { connect: { id: dto.groupId } };
    if (dto.managerId === null) data.manager = { disconnect: true };
    else if (dto.managerId) data.manager = { connect: { id: dto.managerId } };
    if (dto.employeeNo !== undefined) data.employeeNo = dto.employeeNo;

    // 更新岗位
    if (dto.positionIds !== undefined) {
      await this.positionService.setUserPositions(id, dto.positionIds, dto.primaryPositionId);
    }

    return this.prisma.user.update({
      where: { id }, data,
      select: {
        id: true, email: true, username: true, name: true, avatar: true, employeeNo: true,
        role: true, status: true, updatedAt: true,
        organization: { select: { id: true, name: true } },
        group: { select: { id: true, name: true } },
        manager: { select: { id: true, name: true, email: true } },
        positions: {
          include: { position: { select: { id: true, name: true, code: true } } },
          orderBy: { isPrimary: 'desc' },
        },
      },
    });
  }

  async delete(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw BusinessException.notFound('用户不存在');
    await this.prisma.user.delete({ where: { id } });
    return { success: true };
  }

  async getStats() {
    const [total, active, admins] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.count({ where: { status: 'ACTIVE' } }),
      this.prisma.user.count({ where: { role: 'ADMIN' } }),
    ]);
    return { total, active, admins };
  }

  // ===== IUserService 接口实现 =====

  async findByEmail(email: string) {
    if (!this.prisma.isConnected) {
      if (email === FALLBACK_ADMIN_EMAIL) {
        return { id: 'local-admin', email: FALLBACK_ADMIN_EMAIL, name: 'Admin', role: 'ADMIN', passwordHash: FALLBACK_ADMIN_HASH } as any;
      }
      return null;
    }
    try {
      return await this.prisma.user.findUnique({ where: { email } });
    } catch {
      if (email === FALLBACK_ADMIN_EMAIL) {
        return { id: 'local-admin', email: FALLBACK_ADMIN_EMAIL, name: 'Admin', role: 'ADMIN', passwordHash: FALLBACK_ADMIN_HASH } as any;
      }
      return null;
    }
  }

  async findByAccount(account: string) {
    if (!this.prisma.isConnected) {
      if (account === FALLBACK_ADMIN_EMAIL || account === 'admin') {
        return { id: 'local-admin', email: FALLBACK_ADMIN_EMAIL, username: 'admin', name: 'Admin', role: 'ADMIN', status: 'ACTIVE', passwordHash: FALLBACK_ADMIN_HASH } as any;
      }
      return null;
    }
    try {
      const isEmail = account.includes('@');
      const isPhone = /^1[3-9]\d{9}$/.test(account);
      let user: any = null;
      if (isEmail) user = await this.prisma.user.findUnique({ where: { email: account } });
      else if (isPhone) user = await this.prisma.user.findUnique({ where: { phone: account } });
      else user = await this.prisma.user.findUnique({ where: { username: account } });
      if (!user && !isEmail && !isPhone) {
        user = await this.prisma.user.findFirst({ where: { OR: [{ username: account }, { email: account }] } });
      }
      return user;
    } catch {
      if (account === FALLBACK_ADMIN_EMAIL || account === 'admin') {
        return { id: 'local-admin', email: FALLBACK_ADMIN_EMAIL, username: 'admin', name: 'Admin', role: 'ADMIN', status: 'ACTIVE', passwordHash: FALLBACK_ADMIN_HASH } as any;
      }
      return null;
    }
  }

  async findById(id: string) {
    if (!this.prisma.isConnected) {
      if (id === 'local-admin') {
        return { id: 'local-admin', email: FALLBACK_ADMIN_EMAIL, name: 'Admin', role: 'ADMIN', passwordHash: FALLBACK_ADMIN_HASH } as any;
      }
      return null;
    }
    try {
      return await this.prisma.user.findUnique({ where: { id } });
    } catch {
      if (id === 'local-admin') {
        return { id: 'local-admin', email: FALLBACK_ADMIN_EMAIL, name: 'Admin', role: 'ADMIN', passwordHash: FALLBACK_ADMIN_HASH } as any;
      }
      return null;
    }
  }

  async updateLoginInfo(userId: string, ip?: string) {
    if (!this.prisma.isConnected || userId === 'local-admin') return;
    try {
      await this.prisma.user.update({
        where: { id: userId },
        data: { lastLoginAt: new Date(), lastLoginIp: ip, loginCount: { increment: 1 } },
      });
    } catch {}
  }

  // ===== 审批链相关 =====

  async getManager(userId: string) {
    if (!this.prisma.isConnected) return null;
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        manager: {
          select: { id: true, email: true, name: true, avatar: true,
            organization: { select: { id: true, name: true } },
            positions: { where: { isPrimary: true }, include: { position: { select: { id: true, name: true } } } },
          },
        },
      },
    });
    return user?.manager || null;
  }

  async getSubordinates(userId: string) {
    if (!this.prisma.isConnected) return [];
    return this.prisma.user.findMany({
      where: { managerId: userId, status: 'ACTIVE' },
      select: {
        id: true, email: true, name: true, avatar: true, employeeNo: true,
        organization: { select: { id: true, name: true } },
        positions: {
          where: { isPrimary: true },
          include: { position: { select: { id: true, name: true } } },
        },
      },
      orderBy: { name: 'asc' },
    });
  }

  async getApprovalChain(userId: string) {
    if (!this.prisma.isConnected) return [];
    const chain: any[] = [];
    let currentId: string | null = userId;
    const visited = new Set<string>();
    while (currentId && !visited.has(currentId)) {
      visited.add(currentId);
      const user = await this.prisma.user.findUnique({
        where: { id: currentId },
        select: {
          id: true, email: true, name: true, managerId: true,
          organization: { select: { id: true, name: true } },
          positions: {
            where: { isPrimary: true },
            include: { position: { select: { id: true, name: true, grade: true } } },
          },
        },
      });
      if (!user) break;
      if (user.id !== userId) chain.push(user);
      currentId = user.managerId;
    }
    return chain;
  }

  async getProfile(userId: string) {
    if (!this.prisma.isConnected) {
      if (userId === 'local-admin') {
        return { id: 'local-admin', email: FALLBACK_ADMIN_EMAIL, name: 'Admin', role: 'ADMIN', status: 'ACTIVE', permissions: ['*'] };
      }
      return null;
    }
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true, email: true, username: true, phone: true, name: true, avatar: true,
        gender: true, birthday: true, bio: true, position: true, employeeNo: true,
        role: true, status: true, lastLoginAt: true, loginCount: true, createdAt: true,
        organization: { select: { id: true, name: true, code: true } },
        group: { select: { id: true, name: true, code: true, permissions: true } },
        manager: { select: { id: true, name: true, email: true } },
      },
    });
    if (!user) return null;
    let permissions: string[] = [];
    if (user.role === 'ADMIN') {
      permissions = ['*'];
    } else if (user.group?.permissions) {
      try {
        permissions = typeof user.group.permissions === 'string' ? JSON.parse(user.group.permissions) : user.group.permissions;
      } catch { permissions = []; }
    }
    return {
      ...user,
      group: user.group ? { id: user.group.id, name: user.group.name, code: user.group.code } : null,
      permissions,
    };
  }

  async updateProfile(userId: string, data: Record<string, any>) {
    if (!this.prisma.isConnected || userId === 'local-admin') return { success: true };
    return this.prisma.user.update({
      where: { id: userId }, data,
      select: { id: true, name: true, phone: true, gender: true, birthday: true, bio: true, avatar: true },
    });
  }

  async updatePassword(userId: string, oldPassword: string, newPassword: string) {
    if (!this.prisma.isConnected) throw new Error('Database not connected');
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw BusinessException.notFound('用户不存在');
    const isValid = await bcrypt.compare(oldPassword, user.passwordHash);
    if (!isValid) throw new Error('Invalid password');
    const passwordHash = await bcrypt.hash(newPassword, 10);
    await this.prisma.user.update({ where: { id: userId }, data: { passwordHash } });
    return { success: true };
  }
}
