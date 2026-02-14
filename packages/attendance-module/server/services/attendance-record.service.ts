import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';
import { BusinessException } from '@product/core';

@Injectable()
export class AttendanceRecordService {
  constructor(private readonly prisma: PrismaService) {}

  async checkIn(userId: string, data: { location?: string; device?: string }) {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const existing = await this.prisma.attendanceRecord.findFirst({ where: { userId, date: today, checkType: 'CHECK_IN' } });
    if (existing) throw BusinessException.badRequest('今日已签到');
    return this.prisma.attendanceRecord.create({ data: { userId, date: today, checkType: 'CHECK_IN', checkTime: now, location: data.location, device: data.device, status: 'NORMAL' } });
  }

  async checkOut(userId: string, data: { location?: string; device?: string }) {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return this.prisma.attendanceRecord.create({ data: { userId, date: today, checkType: 'CHECK_OUT', checkTime: now, location: data.location, device: data.device, status: 'NORMAL' } });
  }

  async findByUser(userId: string, query: { month?: string; page?: number; pageSize?: number }) {
    const page = query.page || 1; const pageSize = query.pageSize || 31;
    const where: any = { userId };
    if (query.month) { const [y, m] = query.month.split('-').map(Number); where.date = { gte: new Date(y, m - 1, 1), lt: new Date(y, m, 1) }; }
    const [items, total] = await Promise.all([this.prisma.attendanceRecord.findMany({ where, orderBy: { checkTime: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }), this.prisma.attendanceRecord.count({ where })]);
    return { items, total, page, pageSize };
  }

  async getStats(userId: string) {
    const now = new Date(); const month = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
    const summary = await this.prisma.attendanceSummary.findUnique({ where: { userId_month: { userId, month } } });
    return summary || { workDays: 0, actualDays: 0, lateDays: 0, earlyDays: 0, absentDays: 0, leaveDays: 0, overtimeHours: 0 };
  }
}