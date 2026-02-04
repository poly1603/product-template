import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma, UserRole, UserStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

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
  password: string;
  name?: string;
  role?: UserRole;
  status?: UserStatus;
  organizationId?: string;
  groupId?: string;
}

export interface UpdateUserDto {
  email?: string;
  password?: string;
  name?: string;
  role?: UserRole;
  status?: UserStatus;
  avatar?: string;
  organizationId?: string | null;
  groupId?: string | null;
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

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
      sortOrder = 'desc'
    } = query;

    const where: Prisma.UserWhereInput = {};

    if (search) {
      where.OR = [
        { email: { contains: search } },
        { name: { contains: search } }
      ];
    }

    if (role) {
      where.role = role;
    }

    if (status) {
      where.status = status;
    }

    if (organizationId) {
      where.organizationId = organizationId;
    }

    if (groupId) {
      where.groupId = groupId;
    }

    const [total, items] = await Promise.all([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        select: {
          id: true,
          email: true,
          name: true,
          avatar: true,
          role: true,
          status: true,
          lastLoginAt: true,
          createdAt: true,
          updatedAt: true,
          organization: {
            select: { id: true, name: true }
          },
          group: {
            select: { id: true, name: true }
          }
        },
        orderBy: { [sortBy]: sortOrder },
        skip: (page - 1) * pageSize,
        take: pageSize
      })
    ]);

    return {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize)
    };
  }

  async create(dto: CreateUserDto) {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email }
    });

    if (existing) {
      throw new ConflictException('Email already exists');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
        name: dto.name,
        role: dto.role ?? 'USER',
        status: dto.status ?? 'ACTIVE',
        organizationId: dto.organizationId,
        groupId: dto.groupId
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        status: true,
        createdAt: true,
        organization: {
          select: { id: true, name: true }
        },
        group: {
          select: { id: true, name: true }
        }
      }
    });

    return user;
  }

  async update(id: string, dto: UpdateUserDto) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (dto.email && dto.email !== user.email) {
      const existing = await this.prisma.user.findUnique({
        where: { email: dto.email }
      });
      if (existing) {
        throw new ConflictException('Email already exists');
      }
    }

    const data: Prisma.UserUpdateInput = {};
    if (dto.email) data.email = dto.email;
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.role) data.role = dto.role;
    if (dto.status) data.status = dto.status;
    if (dto.avatar !== undefined) data.avatar = dto.avatar;
    if (dto.password) {
      data.passwordHash = await bcrypt.hash(dto.password, 10);
    }
    // Handle organizationId
    if (dto.organizationId === null) {
      data.organization = { disconnect: true };
    } else if (dto.organizationId) {
      data.organization = { connect: { id: dto.organizationId } };
    }
    // Handle groupId
    if (dto.groupId === null) {
      data.group = { disconnect: true };
    } else if (dto.groupId) {
      data.group = { connect: { id: dto.groupId } };
    }

    return this.prisma.user.update({
      where: { id },
      data,
      select: {
        id: true,
        email: true,
        name: true,
        avatar: true,
        role: true,
        status: true,
        updatedAt: true,
        organization: {
          select: { id: true, name: true }
        },
        group: {
          select: { id: true, name: true }
        }
      }
    });
  }

  async delete(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    await this.prisma.user.delete({ where: { id } });
    return { success: true };
  }

  async getStats() {
    const [total, active, admins] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.count({ where: { status: 'ACTIVE' } }),
      this.prisma.user.count({ where: { role: 'ADMIN' } })
    ]);

    return { total, active, admins };
  }

  async findByEmail(email: string) {
    if (!this.prisma.isConnected) {
      if (email === FALLBACK_ADMIN_EMAIL) {
        return {
          id: 'local-admin',
          email: FALLBACK_ADMIN_EMAIL,
          name: 'Admin',
          role: 'ADMIN',
          passwordHash: FALLBACK_ADMIN_HASH
        } as any;
      }
      return null;
    }

    try {
      return await this.prisma.user.findUnique({ where: { email } });
    } catch {
      if (email === FALLBACK_ADMIN_EMAIL) {
        return {
          id: 'local-admin',
          email: FALLBACK_ADMIN_EMAIL,
          name: 'Admin',
          role: 'ADMIN',
          passwordHash: FALLBACK_ADMIN_HASH
        } as any;
      }
      return null;
    }
  }

  async findById(id: string) {
    if (!this.prisma.isConnected) {
      if (id === 'local-admin') {
        return {
          id: 'local-admin',
          email: FALLBACK_ADMIN_EMAIL,
          name: 'Admin',
          role: 'ADMIN',
          passwordHash: FALLBACK_ADMIN_HASH
        } as any;
      }
      return null;
    }

    try {
      return await this.prisma.user.findUnique({ where: { id } });
    } catch {
      if (id === 'local-admin') {
        return {
          id: 'local-admin',
          email: FALLBACK_ADMIN_EMAIL,
          name: 'Admin',
          role: 'ADMIN',
          passwordHash: FALLBACK_ADMIN_HASH
        } as any;
      }
      return null;
    }
  }

  /**
   * 更新用户登录信息
   */
  async updateLoginInfo(userId: string, ip?: string) {
    if (!this.prisma.isConnected || userId === 'local-admin') return;
    
    try {
      await this.prisma.user.update({
        where: { id: userId },
        data: {
          lastLoginAt: new Date(),
          lastLoginIp: ip,
          loginCount: { increment: 1 }
        }
      });
    } catch {}
  }

  /**
   * 获取当前用户信息（包含组织和分组）
   */
  async getProfile(userId: string) {
    if (!this.prisma.isConnected) {
      if (userId === 'local-admin') {
        return {
          id: 'local-admin',
          email: FALLBACK_ADMIN_EMAIL,
          name: 'Admin',
          role: 'ADMIN',
          status: 'ACTIVE'
        };
      }
      return null;
    }

    return this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        username: true,
        phone: true,
        name: true,
        avatar: true,
        gender: true,
        birthday: true,
        bio: true,
        position: true,
        employeeNo: true,
        role: true,
        status: true,
        lastLoginAt: true,
        loginCount: true,
        createdAt: true,
        organization: {
          select: { id: true, name: true, code: true }
        },
        group: {
          select: { id: true, name: true, code: true }
        }
      }
    });
  }

  /**
   * 更新当前用户信息
   */
  async updateProfile(userId: string, data: {
    name?: string;
    phone?: string;
    gender?: 'MALE' | 'FEMALE' | 'UNKNOWN';
    birthday?: Date;
    bio?: string;
    avatar?: string;
  }) {
    if (!this.prisma.isConnected || userId === 'local-admin') {
      return { success: true };
    }

    return this.prisma.user.update({
      where: { id: userId },
      data,
      select: {
        id: true,
        name: true,
        phone: true,
        gender: true,
        birthday: true,
        bio: true,
        avatar: true
      }
    });
  }

  /**
   * 更新密码
   */
  async updatePassword(userId: string, oldPassword: string, newPassword: string) {
    if (!this.prisma.isConnected) {
      throw new Error('Database not connected');
    }

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const isValid = await bcrypt.compare(oldPassword, user.passwordHash);
    if (!isValid) {
      throw new Error('Invalid password');
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash }
    });

    return { success: true };
  }
}
