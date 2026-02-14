import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';
import { BusinessException } from '@product/core';

@Injectable()
export class AttendanceRuleService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() { return this.prisma.attendanceRule.findMany({ orderBy: { createdAt: 'desc' } }); }
  async findDefault() { return this.prisma.attendanceRule.findFirst({ where: { isDefault: true, isEnabled: true } }); }
  async create(data: { name: string; checkInTime?: string; checkOutTime?: string; lateThreshold?: number; earlyThreshold?: number; isDefault?: boolean }) {
    if (data.isDefault) await this.prisma.attendanceRule.updateMany({ where: { isDefault: true }, data: { isDefault: false } });
    return this.prisma.attendanceRule.create({ data: data as any });
  }
  async update(id: string, data: any) {
    if (data.isDefault) await this.prisma.attendanceRule.updateMany({ where: { isDefault: true, id: { not: id } }, data: { isDefault: false } });
    return this.prisma.attendanceRule.update({ where: { id }, data });
  }
  async remove(id: string) { await this.prisma.attendanceRule.delete({ where: { id } }); }
}