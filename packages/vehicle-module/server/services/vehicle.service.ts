import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';
import { BusinessException } from '@product/core';

@Injectable()
export class VehicleService {
  constructor(private readonly prisma: PrismaService) {}

  // ── 车辆 ──
  async findAll() { return this.prisma.vehicle.findMany({ where: { isEnabled: true }, orderBy: { createdAt: 'desc' } }); }
  async create(data: { plateNumber: string; brand?: string; modelName?: string; color?: string }) { return this.prisma.vehicle.create({ data: data as any }); }
  async update(id: string, data: any) { return this.prisma.vehicle.update({ where: { id }, data }); }
  async remove(id: string) { await this.prisma.vehicle.delete({ where: { id } }); }

  // ── 用车申请 ──
  async book(userId: string, data: { vehicleId: string; purpose: string; startTime: string; endTime: string }) {
    const start = new Date(data.startTime); const end = new Date(data.endTime);
    const conflict = await this.prisma.vehicleBooking.findFirst({ where: { vehicleId: data.vehicleId, status: { in: ['APPROVED', 'IN_USE'] }, startTime: { lt: end }, endTime: { gt: start } } });
    if (conflict) throw BusinessException.badRequest('该时间段车辆已被预约');
    return this.prisma.vehicleBooking.create({ data: { vehicleId: data.vehicleId, userId, purpose: data.purpose, startTime: start, endTime: end } });
  }
  async findBookings(query: { userId?: string; status?: string; page?: number; pageSize?: number }) {
    const page = query.page || 1; const pageSize = query.pageSize || 20;
    const where: any = {};
    if (query.userId) where.userId = query.userId;
    if (query.status) where.status = query.status;
    const [items, total] = await Promise.all([
      this.prisma.vehicleBooking.findMany({ where, include: { vehicle: true }, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
      this.prisma.vehicleBooking.count({ where }),
    ]);
    return { items, total, page, pageSize };
  }
  async approveBooking(id: string, approvedBy: string) { return this.prisma.vehicleBooking.update({ where: { id }, data: { status: 'APPROVED', approvedBy } }); }
  async rejectBooking(id: string) { return this.prisma.vehicleBooking.update({ where: { id }, data: { status: 'REJECTED' } }); }

  // ── 维保 ──
  async findMaintenances(query: { vehicleId?: string; page?: number; pageSize?: number }) {
    const page = query.page || 1; const pageSize = query.pageSize || 20;
    const where: any = {};
    if (query.vehicleId) where.vehicleId = query.vehicleId;
    const [items, total] = await Promise.all([
      this.prisma.vehicleMaintenance.findMany({ where, include: { vehicle: true }, orderBy: { date: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
      this.prisma.vehicleMaintenance.count({ where }),
    ]);
    return { items, total, page, pageSize };
  }
  async addMaintenance(data: { vehicleId: string; type: string; description?: string; cost?: number; date: string; nextDate?: string }) {
    return this.prisma.vehicleMaintenance.create({ data: { vehicleId: data.vehicleId, type: data.type, description: data.description, cost: data.cost, date: new Date(data.date), nextDate: data.nextDate ? new Date(data.nextDate) : undefined } });
  }
  async updateMaintenance(id: string, data: any) {
    if (data.date) data.date = new Date(data.date);
    if (data.nextDate) data.nextDate = new Date(data.nextDate);
    return this.prisma.vehicleMaintenance.update({ where: { id }, data });
  }
  async removeMaintenance(id: string) { await this.prisma.vehicleMaintenance.delete({ where: { id } }); }
}
