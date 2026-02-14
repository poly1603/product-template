import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';
import { BusinessException } from '@product/core';

@Injectable()
export class MeetingBookingService {
  constructor(private readonly prisma: PrismaService) {}

  async create(organizerId: string, data: { roomId: string; title: string; description?: string; startTime: string; endTime: string; attendeeIds?: string[] }) {
    const start = new Date(data.startTime); const end = new Date(data.endTime);
    // 冲突检测
    const conflict = await this.prisma.meetingBooking.findFirst({ where: { roomId: data.roomId, status: { in: ['PENDING', 'CONFIRMED'] }, startTime: { lt: end }, endTime: { gt: start } } });
    if (conflict) throw BusinessException.badRequest('该时间段会议室已被预约');
    return this.prisma.meetingBooking.create({ data: { roomId: data.roomId, organizerId, title: data.title, description: data.description, startTime: start, endTime: end, status: 'CONFIRMED', attendees: data.attendeeIds?.length ? { create: data.attendeeIds.map(uid => ({ userId: uid })) } : undefined }, include: { attendees: true, room: true } });
  }

  async findByUser(userId: string, query: { status?: string; page?: number; pageSize?: number }) {
    const page = query.page || 1; const pageSize = query.pageSize || 20;
    const where: any = { OR: [{ organizerId: userId }, { attendees: { some: { userId } } }] };
    if (query.status) where.status = query.status;
    const [items, total] = await Promise.all([this.prisma.meetingBooking.findMany({ where, include: { room: true, attendees: true }, orderBy: { startTime: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }), this.prisma.meetingBooking.count({ where })]);
    return { items, total, page, pageSize };
  }

  async cancel(id: string, userId: string) {
    const b = await this.prisma.meetingBooking.findUnique({ where: { id } });
    if (!b) throw BusinessException.notFound('预约不存在');
    if (b.organizerId !== userId) throw BusinessException.forbidden('只有组织者可以取消');
    return this.prisma.meetingBooking.update({ where: { id }, data: { status: 'CANCELLED' } });
  }

  async saveMinutes(bookingId: string, userId: string, content: string) {
    return this.prisma.meetingMinutes.upsert({ where: { bookingId }, create: { bookingId, content, createdBy: userId }, update: { content } });
  }

  async getMinutes(bookingId: string) { return this.prisma.meetingMinutes.findUnique({ where: { bookingId } }); }
}