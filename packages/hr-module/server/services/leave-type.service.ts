import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';
import { BusinessException } from '@product/core';

@Injectable()
export class LeaveTypeService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.leaveType.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
  }

  async findEnabled() {
    return this.prisma.leaveType.findMany({
      where: { isEnabled: true },
      orderBy: [{ sortOrder: 'asc' }],
    });
  }

  async findById(id: string) {
    const item = await this.prisma.leaveType.findUnique({ where: { id } });
    if (!item) throw BusinessException.notFound('假期类型不存在');
    return item;
  }

  async create(data: {
    name: string; code: string; description?: string;
    unit?: string; hoursPerDay?: number;
    defaultHours?: number; maxHours?: number;
    isPaid?: boolean; needBalance?: boolean; affectsAttendance?: boolean;
    sortOrder?: number;
  }) {
    const exists = await this.prisma.leaveType.findUnique({ where: { code: data.code } });
    if (exists) throw BusinessException.badRequest('编码已存在');

    return this.prisma.leaveType.create({
      data: {
        name: data.name,
        code: data.code,
        description: data.description,
        unit: (data.unit as any) || 'DAY',
        hoursPerDay: data.hoursPerDay ?? 8,
        defaultHours: data.defaultHours ?? 0,
        maxHours: data.maxHours ?? 0,
        isPaid: data.isPaid ?? true,
        needBalance: data.needBalance ?? true,
        affectsAttendance: data.affectsAttendance ?? true,
        sortOrder: data.sortOrder ?? 0,
      },
    });
  }

  async update(id: string, data: {
    name?: string; description?: string;
    unit?: string; hoursPerDay?: number;
    defaultHours?: number; maxHours?: number;
    isPaid?: boolean; needBalance?: boolean; affectsAttendance?: boolean;
    isEnabled?: boolean; sortOrder?: number;
  }) {
    await this.findById(id);
    return this.prisma.leaveType.update({
      where: { id },
      data: {
        name: data.name,
        description: data.description,
        unit: data.unit as any,
        hoursPerDay: data.hoursPerDay,
        defaultHours: data.defaultHours,
        maxHours: data.maxHours,
        isPaid: data.isPaid,
        needBalance: data.needBalance,
        affectsAttendance: data.affectsAttendance,
        isEnabled: data.isEnabled,
        sortOrder: data.sortOrder,
      },
    });
  }

  async delete(id: string) {
    await this.findById(id);
    const usageCount = await this.prisma.leaveRequest.count({ where: { typeId: id } });
    if (usageCount > 0) throw BusinessException.badRequest(`该类型已有 ${usageCount} 条请假记录，无法删除`);
    await this.prisma.leaveType.delete({ where: { id } });
    return { success: true };
  }
}
