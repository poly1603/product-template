import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';

@Injectable()
export class VisitorService {
  constructor(
    @Inject('PrismaService') private readonly prisma: PrismaService & Record<string, any>,
  ) {}

  /* ──── Registrations ──── */
  async findAllRegistrations(query: any) {
    const { keyword, status, page = 1, pageSize = 20 } = query;
    const where: any = {};
    if (keyword) where.OR = [{ visitorName: { contains: keyword } }, { visitorPhone: { contains: keyword } }];
    if (status) where.status = status;
    const [items, total] = await Promise.all([
      this.prisma.visitorRegistration.findMany({ where, skip: (page - 1) * pageSize, take: +pageSize, orderBy: { visitDate: 'desc' } }),
      this.prisma.visitorRegistration.count({ where }),
    ]);
    return { items, total };
  }
  async createRegistration(data: any) { return this.prisma.visitorRegistration.create({ data }); }
  async updateRegistration(id: string, data: any) { return this.prisma.visitorRegistration.update({ where: { id }, data }); }
  async deleteRegistration(id: string) { return this.prisma.visitorRegistration.delete({ where: { id } }); }
  async approveRegistration(id: string, approvedBy: string, approved: boolean) {
    return this.prisma.visitorRegistration.update({
      where: { id },
      data: { status: approved ? 'APPROVED' : 'REJECTED', approvedBy, approvedAt: new Date() },
    });
  }

  /* ──── Check In / Out ──── */
  async checkIn(registrationId: string, data: any) {
    await this.prisma.visitorRegistration.update({ where: { id: registrationId }, data: { status: 'CHECKED_IN' } });
    return this.prisma.visitRecord.create({ data: { ...data, registrationId, checkInAt: new Date() } });
  }
  async checkOut(recordId: string) {
    const rec = await this.prisma.visitRecord.update({ where: { id: recordId }, data: { checkOutAt: new Date() } });
    await this.prisma.visitorRegistration.update({ where: { id: rec.registrationId }, data: { status: 'CHECKED_OUT' } });
    return rec;
  }

  /* ──── Visit Records ──── */
  async findAllRecords(query: any) {
    const { page = 1, pageSize = 20 } = query;
    const [items, total] = await Promise.all([
      this.prisma.visitRecord.findMany({ include: { registration: true }, skip: (page - 1) * pageSize, take: +pageSize, orderBy: { createdAt: 'desc' } }),
      this.prisma.visitRecord.count(),
    ]);
    return { items, total };
  }

  /* ──── Blacklist ──── */
  async findAllBlacklist(query: any) {
    const { keyword, page = 1, pageSize = 20 } = query;
    const where: any = {};
    if (keyword) where.OR = [{ name: { contains: keyword } }, { idCard: { contains: keyword } }];
    const [items, total] = await Promise.all([
      this.prisma.visitorBlacklist.findMany({ where, skip: (page - 1) * pageSize, take: +pageSize, orderBy: { createdAt: 'desc' } }),
      this.prisma.visitorBlacklist.count({ where }),
    ]);
    return { items, total };
  }
  async createBlacklist(data: any) { return this.prisma.visitorBlacklist.create({ data }); }
  async updateBlacklist(id: string, data: any) { return this.prisma.visitorBlacklist.update({ where: { id }, data }); }
  async deleteBlacklist(id: string) { return this.prisma.visitorBlacklist.delete({ where: { id } }); }
}
