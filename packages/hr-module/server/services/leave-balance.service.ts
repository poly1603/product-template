import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';
import { BusinessException } from '@product/core';

@Injectable()
export class LeaveBalanceService {
  constructor(private readonly prisma: PrismaService) {}

  // ═══════════════════ 查询 ═══════════════════

  async getMyBalance(userId: string, year: number) {
    const balances = await this.prisma.leaveBalance.findMany({
      where: { userId, year },
      include: { type: { select: { id: true, name: true, code: true, unit: true, hoursPerDay: true } } },
      orderBy: { type: { sortOrder: 'asc' } },
    });
    return balances.map(b => ({
      ...b,
      availableHours: b.totalHours - b.usedHours - b.frozenHours,
    }));
  }

  async getAllBalances(query: { year: number; page?: number; pageSize?: number; search?: string; organizationId?: string; typeId?: string }) {
    const page = query.page || 1;
    const pageSize = Math.min(query.pageSize || 20, 100);
    const where: any = {};

    // 构建用户筛选
    const userWhere: any = { status: 'ACTIVE' };
    if (query.search) {
      userWhere.OR = [
        { name: { contains: query.search } },
        { email: { contains: query.search } },
        { employeeNo: { contains: query.search } },
      ];
    }
    if (query.organizationId) userWhere.organizationId = query.organizationId;

    const users = await this.prisma.user.findMany({
      where: userWhere,
      select: { id: true, name: true, email: true, employeeNo: true, organization: { select: { id: true, name: true } } },
    });
    const userIds = users.map(u => u.id);
    const userMap = new Map(users.map(u => [u.id, u]));

    where.userId = { in: userIds };
    where.year = query.year;
    if (query.typeId) where.typeId = query.typeId;

    const [total, items] = await Promise.all([
      this.prisma.leaveBalance.count({ where }),
      this.prisma.leaveBalance.findMany({
        where,
        include: { type: { select: { id: true, name: true, code: true, unit: true, hoursPerDay: true } } },
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return {
      items: items.map(b => ({
        ...b,
        availableHours: b.totalHours - b.usedHours - b.frozenHours,
        user: userMap.get(b.userId) || null,
      })),
      total,
      page,
      pageSize,
    };
  }

  // ═══════════════════ 初始化/调整 ═══════════════════

  async initBalance(data: { userId: string; typeId: string; year: number; totalHours: number; memo?: string }) {
    return this.prisma.leaveBalance.upsert({
      where: { userId_typeId_year: { userId: data.userId, typeId: data.typeId, year: data.year } },
      create: {
        userId: data.userId,
        typeId: data.typeId,
        year: data.year,
        totalHours: data.totalHours,
        memo: data.memo,
      },
      update: {
        totalHours: data.totalHours,
        memo: data.memo,
      },
    });
  }

  /** 统一发放 */
  async batchGrant(data: {
    typeId: string; year: number;
    hours?: number; // 不传则使用 LeaveType.defaultHours
    scope: 'ALL' | 'ORG'; organizationId?: string;
    memo?: string;
  }) {
    const leaveType = await this.prisma.leaveType.findUnique({ where: { id: data.typeId } });
    if (!leaveType) throw BusinessException.notFound('假期类型不存在');

    const hours = data.hours ?? leaveType.defaultHours;
    if (hours <= 0) throw BusinessException.badRequest('发放小时数必须大于0');

    // 找到目标用户
    const userWhere: any = { status: 'ACTIVE' };
    if (data.scope === 'ORG') {
      if (!data.organizationId) throw BusinessException.badRequest('按组织发放需指定组织');
      userWhere.organizationId = data.organizationId;
    }

    const users = await this.prisma.user.findMany({ where: userWhere, select: { id: true } });
    if (users.length === 0) throw BusinessException.badRequest('没有符合条件的用户');

    let created = 0;
    let updated = 0;
    for (const user of users) {
      const existing = await this.prisma.leaveBalance.findUnique({
        where: { userId_typeId_year: { userId: user.id, typeId: data.typeId, year: data.year } },
      });
      if (existing) {
        await this.prisma.leaveBalance.update({
          where: { id: existing.id },
          data: { totalHours: hours, memo: data.memo },
        });
        updated++;
      } else {
        await this.prisma.leaveBalance.create({
          data: { userId: user.id, typeId: data.typeId, year: data.year, totalHours: hours, memo: data.memo },
        });
        created++;
      }
    }

    return { total: users.length, created, updated };
  }

  // ═══════════════════ 内部方法（供其他 Service 调用） ═══════════════════

  async getAvailable(userId: string, typeId: string, year: number): Promise<number> {
    const balance = await this.prisma.leaveBalance.findUnique({
      where: { userId_typeId_year: { userId, typeId, year } },
    });
    if (!balance) return 0;
    return balance.totalHours - balance.usedHours - balance.frozenHours;
  }

  async freeze(userId: string, typeId: string, year: number, hours: number) {
    const balance = await this.prisma.leaveBalance.findUnique({
      where: { userId_typeId_year: { userId, typeId, year } },
    });
    if (!balance) throw BusinessException.badRequest('无可用余额');
    const available = balance.totalHours - balance.usedHours - balance.frozenHours;
    if (available < hours) throw BusinessException.badRequest(`余额不足，可用 ${available} 小时，申请 ${hours} 小时`);

    await this.prisma.leaveBalance.update({
      where: { id: balance.id },
      data: { frozenHours: { increment: hours } },
    });
  }

  async unfreeze(userId: string, typeId: string, year: number, hours: number) {
    const balance = await this.prisma.leaveBalance.findUnique({
      where: { userId_typeId_year: { userId, typeId, year } },
    });
    if (!balance) return;
    await this.prisma.leaveBalance.update({
      where: { id: balance.id },
      data: { frozenHours: { decrement: Math.min(hours, balance.frozenHours) } },
    });
  }

  async deductFromFrozen(userId: string, typeId: string, year: number, hours: number) {
    const balance = await this.prisma.leaveBalance.findUnique({
      where: { userId_typeId_year: { userId, typeId, year } },
    });
    if (!balance) return;
    await this.prisma.leaveBalance.update({
      where: { id: balance.id },
      data: {
        frozenHours: { decrement: Math.min(hours, balance.frozenHours) },
        usedHours: { increment: hours },
      },
    });
  }

  // ═══════════════════ 加班余额 ═══════════════════

  async getOvertimeBalance(userId: string, year: number) {
    if (!userId) {
      throw new Error('userId is required');
    }
    const balance = await this.prisma.overtimeBalance.findUnique({
      where: { userId_year: { userId, year } },
    });
    if (!balance) return { totalHours: 0, usedHours: 0, frozenHours: 0, availableHours: 0 };
    return { ...balance, availableHours: balance.totalHours - balance.usedHours - balance.frozenHours };
  }

  async addOvertimeHours(userId: string, year: number, hours: number) {
    await this.prisma.overtimeBalance.upsert({
      where: { userId_year: { userId, year } },
      create: { userId, year, totalHours: hours },
      update: { totalHours: { increment: hours } },
    });
  }

  async freezeOvertime(userId: string, year: number, hours: number) {
    const balance = await this.prisma.overtimeBalance.findUnique({
      where: { userId_year: { userId, year } },
    });
    const available = balance ? balance.totalHours - balance.usedHours - balance.frozenHours : 0;
    if (available < hours) throw BusinessException.badRequest(`调休余额不足，可用 ${available} 小时，申请 ${hours} 小时`);

    await this.prisma.overtimeBalance.update({
      where: { userId_year: { userId, year } },
      data: { frozenHours: { increment: hours } },
    });
  }

  async unfreezeOvertime(userId: string, year: number, hours: number) {
    const balance = await this.prisma.overtimeBalance.findUnique({
      where: { userId_year: { userId, year } },
    });
    if (!balance) return;
    await this.prisma.overtimeBalance.update({
      where: { userId_year: { userId, year } },
      data: { frozenHours: { decrement: Math.min(hours, balance.frozenHours) } },
    });
  }

  async deductOvertimeFromFrozen(userId: string, year: number, hours: number) {
    const balance = await this.prisma.overtimeBalance.findUnique({
      where: { userId_year: { userId, year } },
    });
    if (!balance) return;
    await this.prisma.overtimeBalance.update({
      where: { userId_year: { userId, year } },
      data: {
        frozenHours: { decrement: Math.min(hours, balance.frozenHours) },
        usedHours: { increment: hours },
      },
    });
  }
}
