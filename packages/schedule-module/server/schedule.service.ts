import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '@product/server-common';
import { BusinessException } from '@product/core';
import type { IScheduleService } from '@product/core';

// ═══════════════════════════════════════════════════════════
// DTOs
// ═══════════════════════════════════════════════════════════

export interface CreateCalendarDto {
  name: string;
  description?: string;
  color?: string;
  type?: 'PERSONAL' | 'SHARED' | 'TEAM';
  isPublic?: boolean;
}

export interface UpdateCalendarDto {
  name?: string;
  description?: string;
  color?: string;
  type?: 'PERSONAL' | 'SHARED' | 'TEAM';
  isPublic?: boolean;
  sortOrder?: number;
}

export interface CreateEventDto {
  calendarId: string;
  title: string;
  description?: string;
  location?: string;
  startTime: string;
  endTime: string;
  isAllDay?: boolean;
  recurrenceRule?: any;
  color?: string;
  category?: string;
  status?: string;
  priority?: string;
  attendees?: Array<{ userId: string; displayName?: string; role?: string }>;
  reminders?: Array<{ type?: string; minutesBefore: number }>;
}

export interface UpdateEventDto {
  title?: string;
  description?: string;
  location?: string;
  calendarId?: string;
  startTime?: string;
  endTime?: string;
  isAllDay?: boolean;
  recurrenceRule?: any;
  color?: string;
  category?: string;
  status?: string;
  priority?: string;
}

export interface EventQueryDto {
  page?: number;
  pageSize?: number;
  calendarId?: string;
  startDate?: string;
  endDate?: string;
  category?: string;
  status?: string;
  priority?: string;
  search?: string;
}

// ═══════════════════════════════════════════════════════════
// Service
// ═══════════════════════════════════════════════════════════

const VALID_REMINDER_TYPES = ['NOTIFICATION', 'EMAIL', 'PUSH'] as const;
function toReminderType(type?: string): any {
  if (type && VALID_REMINDER_TYPES.includes(type as any)) return type;
  return 'NOTIFICATION';
}

@Injectable()
export class ScheduleService implements IScheduleService {
  private readonly logger = new Logger('ScheduleService');

  constructor(private readonly prisma: PrismaService) {}

  // ───────────── Calendar CRUD ─────────────

  async getCalendars(userId: string) {
    return this.prisma.calendar.findMany({
      where: {
        OR: [
          { ownerId: userId },
          { isPublic: true },
        ],
      },
      include: { _count: { select: { events: true } } },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
  }

  async createCalendar(userId: string, dto: CreateCalendarDto) {
    // 如果是第一个日历，设为默认
    const count = await this.prisma.calendar.count({ where: { ownerId: userId } });

    return this.prisma.calendar.create({
      data: {
        name: dto.name,
        description: dto.description,
        color: dto.color || '#3b82f6',
        type: dto.type || 'PERSONAL',
        isPublic: dto.isPublic || false,
        ownerId: userId,
        isDefault: count === 0,
      },
    });
  }

  async updateCalendar(userId: string, calendarId: string, dto: UpdateCalendarDto) {
    const calendar = await this.prisma.calendar.findFirst({
      where: { id: calendarId, ownerId: userId },
    });
    if (!calendar) throw BusinessException.notFound('日历不存在');

    return this.prisma.calendar.update({
      where: { id: calendarId },
      data: {
        name: dto.name,
        description: dto.description,
        color: dto.color,
        type: dto.type as any,
        isPublic: dto.isPublic,
        sortOrder: dto.sortOrder,
      },
    });
  }

  async deleteCalendar(userId: string, calendarId: string) {
    const calendar = await this.prisma.calendar.findFirst({
      where: { id: calendarId, ownerId: userId },
    });
    if (!calendar) throw BusinessException.notFound('日历不存在');
    if (calendar.isDefault) throw BusinessException.badRequest('不能删除默认日历');

    await this.prisma.calendar.delete({ where: { id: calendarId } });
    return { success: true };
  }

  /** 确保用户有默认日历，没有则自动创建 */
  async ensureDefaultCalendar(userId: string): Promise<string> {
    const existing = await this.prisma.calendar.findFirst({
      where: { ownerId: userId, isDefault: true },
    });
    if (existing) return existing.id;

    const cal = await this.prisma.calendar.create({
      data: {
        name: '我的日历',
        color: '#3b82f6',
        type: 'PERSONAL',
        ownerId: userId,
        isDefault: true,
      },
    });
    return cal.id;
  }

  // ───────────── Event CRUD ─────────────

  async getEvents(userId: string, query: EventQueryDto) {
    const page = Number(query.page) || 1;
    const pageSize = Math.min(Number(query.pageSize) || 20, 100);

    // 找到用户有权查看的日历ID列表
    const calendarIds = await this.getAccessibleCalendarIds(userId, query.calendarId);

    const where: any = { calendarId: { in: calendarIds } };

    if (query.startDate) where.endTime = { gte: new Date(query.startDate) };
    if (query.endDate) {
      where.startTime = { ...(where.startTime || {}), lte: new Date(query.endDate) };
    }
    if (query.category) where.category = query.category;
    if (query.status) where.status = query.status;
    if (query.priority) where.priority = query.priority;
    if (query.search) {
      where.OR = [
        { title: { contains: query.search } },
        { description: { contains: query.search } },
        { location: { contains: query.search } },
      ];
    }

    const [total, items] = await Promise.all([
      this.prisma.calendarEvent.count({ where }),
      this.prisma.calendarEvent.findMany({
        where,
        include: {
          calendar: { select: { id: true, name: true, color: true } },
          attendees: true,
          reminders: true,
          _count: { select: { attendees: true } },
        },
        orderBy: { startTime: 'asc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return {
      items: items.map(this.formatEvent),
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async getEventById(userId: string, eventId: string) {
    const event = await this.prisma.calendarEvent.findUnique({
      where: { id: eventId },
      include: {
      calendar: { select: { id: true, name: true, color: true, ownerId: true, isPublic: true } },
        attendees: true,
        reminders: true,
      },
    });
    if (!event) throw BusinessException.notFound('事件不存在');

    // 权限检查：创建者、日历所有者、参与者、或公开日历
    const isOwner = event.creatorId === userId || event.calendar.ownerId === userId;
    const isAttendee = event.attendees.some(a => a.userId === userId);
    const isPublicCalendar = (event.calendar as any).isPublic === true;
    if (!isOwner && !isAttendee && !isPublicCalendar) {
      throw BusinessException.forbidden('无权查看此事件');
    }

    return this.formatEvent(event);
  }

  async createEvent(userId: string, dto: CreateEventDto) {
    // 确保有日历
    let calendarId = dto.calendarId;
    if (!calendarId) {
      calendarId = await this.ensureDefaultCalendar(userId);
    }

    // 验证日历权限
    const calendar = await this.prisma.calendar.findFirst({
      where: {
        id: calendarId,
        OR: [{ ownerId: userId }, { isPublic: true, type: 'SHARED' }],
      },
    });
    if (!calendar) throw BusinessException.notFound('日历不存在或无权限');

    const event = await this.prisma.calendarEvent.create({
      data: {
        calendarId,
        title: dto.title,
        description: dto.description,
        location: dto.location,
        startTime: new Date(dto.startTime),
        endTime: new Date(dto.endTime),
        isAllDay: dto.isAllDay || false,
        recurrenceRule: dto.recurrenceRule ? JSON.stringify(dto.recurrenceRule) : null,
        color: dto.color,
        category: (dto.category as any) || 'OTHER',
        status: (dto.status as any) || 'CONFIRMED',
        priority: (dto.priority as any) || 'NORMAL',
        creatorId: userId,
        // 创建提醒
        reminders: dto.reminders?.length ? {
          createMany: {
            data: dto.reminders.map(r => ({
              type: toReminderType(r.type),
              minutesBefore: r.minutesBefore,
            })),
          },
        } : undefined,
        // 创建参与者（创建者自动为 ORGANIZER）
        attendees: {
          createMany: {
            data: [
              { userId, role: 'ORGANIZER', rsvpStatus: 'ACCEPTED' },
              ...(dto.attendees || []).filter(a => a.userId !== userId).map(a => ({
                userId: a.userId,
                displayName: a.displayName,
                role: (a.role as any) || 'REQUIRED',
                rsvpStatus: 'PENDING' as const,
              })),
            ],
          },
        },
      },
      include: {
        calendar: { select: { id: true, name: true, color: true } },
        attendees: true,
        reminders: true,
      },
    });

    // 冲突检测
    const conflicts = await this.detectConflicts(
      calendarId,
      new Date(dto.startTime),
      new Date(dto.endTime),
    );

    return { ...this.formatEvent(event), conflicts };
  }

  async updateEvent(userId: string, eventId: string, dto: UpdateEventDto) {
    const event = await this.prisma.calendarEvent.findUnique({
      where: { id: eventId },
      include: { calendar: { select: { ownerId: true } } },
    });
    if (!event) throw BusinessException.notFound('事件不存在');
    if (event.creatorId !== userId && event.calendar.ownerId !== userId) {
      throw BusinessException.forbidden('无权修改此事件');
    }

    const updated = await this.prisma.calendarEvent.update({
      where: { id: eventId },
      data: {
        title: dto.title,
        description: dto.description,
        location: dto.location,
        calendarId: dto.calendarId,
        startTime: dto.startTime ? new Date(dto.startTime) : undefined,
        endTime: dto.endTime ? new Date(dto.endTime) : undefined,
        isAllDay: dto.isAllDay,
        recurrenceRule: dto.recurrenceRule !== undefined
          ? (dto.recurrenceRule ? JSON.stringify(dto.recurrenceRule) : null)
          : undefined,
        color: dto.color,
        category: dto.category as any,
        status: dto.status as any,
        priority: dto.priority as any,
      },
      include: {
        calendar: { select: { id: true, name: true, color: true } },
        attendees: true,
        reminders: true,
      },
    });

    // 冲突检测
    const startT = dto.startTime ? new Date(dto.startTime) : updated.startTime;
    const endT = dto.endTime ? new Date(dto.endTime) : updated.endTime;
    const calId = dto.calendarId || updated.calendarId;
    const conflicts = await this.detectConflicts(calId, startT, endT, eventId);

    return { ...this.formatEvent(updated), conflicts };
  }

  async deleteEvent(userId: string, eventId: string) {
    const event = await this.prisma.calendarEvent.findUnique({
      where: { id: eventId },
      include: { calendar: { select: { ownerId: true } } },
    });
    if (!event) throw BusinessException.notFound('事件不存在');
    if (event.creatorId !== userId && event.calendar.ownerId !== userId) {
      throw BusinessException.forbidden('无权删除此事件');
    }

    await this.prisma.calendarEvent.delete({ where: { id: eventId } });
    return { success: true };
  }

  // ───────────── Attendees ─────────────

  async addAttendees(userId: string, eventId: string, attendees: Array<{ userId: string; displayName?: string; role?: string }>) {
    const event = await this.prisma.calendarEvent.findUnique({ where: { id: eventId } });
    if (!event) throw BusinessException.notFound('事件不存在');
    if (event.creatorId !== userId) throw BusinessException.forbidden('只有创建者能邀请参与者');

    const data = attendees.map(a => ({
      eventId,
      userId: a.userId,
      displayName: a.displayName,
      role: (a.role as any) || 'REQUIRED',
      rsvpStatus: 'PENDING' as const,
    }));

    await this.prisma.eventAttendee.createMany({ data, skipDuplicates: true });

    return this.prisma.eventAttendee.findMany({
      where: { eventId },
    });
  }

  async rsvp(userId: string, eventId: string, status: 'ACCEPTED' | 'DECLINED' | 'TENTATIVE') {
    const attendee = await this.prisma.eventAttendee.findFirst({
      where: { eventId, userId },
    });
    if (!attendee) throw BusinessException.notFound('未被邀请参加此事件');

    return this.prisma.eventAttendee.update({
      where: { id: attendee.id },
      data: { rsvpStatus: status, respondedAt: new Date() },
    });
  }

  async removeAttendee(userId: string, eventId: string, targetUserId: string) {
    const event = await this.prisma.calendarEvent.findUnique({ where: { id: eventId } });
    if (!event) throw BusinessException.notFound('事件不存在');
    if (event.creatorId !== userId) throw BusinessException.forbidden('只有创建者能移除参与者');

    await this.prisma.eventAttendee.deleteMany({
      where: { eventId, userId: targetUserId, role: { not: 'ORGANIZER' } },
    });
    return { success: true };
  }

  // ───────────── Reminders ─────────────

  async setReminders(userId: string, eventId: string, reminders: Array<{ type?: string; minutesBefore: number }>) {
    const event = await this.prisma.calendarEvent.findUnique({ where: { id: eventId } });
    if (!event) throw BusinessException.notFound('事件不存在');
    if (event.creatorId !== userId) throw BusinessException.forbidden('只有创建者能设置提醒');

    // 清除旧提醒，重新创建
    await this.prisma.eventReminder.deleteMany({ where: { eventId } });
    await this.prisma.eventReminder.createMany({
      data: reminders.map(r => ({
        eventId,
        type: toReminderType(r.type),
        minutesBefore: r.minutesBefore,
      })),
    });

    return this.prisma.eventReminder.findMany({ where: { eventId } });
  }

  // ───────────── Convenience Queries ─────────────

  async getTodayEvents(userId: string) {
    const calendarIds = await this.getAccessibleCalendarIds(userId);
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const events = await this.prisma.calendarEvent.findMany({
      where: {
        calendarId: { in: calendarIds },
        status: { not: 'CANCELLED' },
        startTime: { lte: todayEnd },
        endTime: { gte: todayStart },
      },
      include: {
        calendar: { select: { id: true, name: true, color: true } },
        attendees: true,
      },
      orderBy: { startTime: 'asc' },
    });

    return events.map(this.formatEvent);
  }

  async getUpcomingEvents(userId: string, limit = 10) {
    const calendarIds = await this.getAccessibleCalendarIds(userId);

    const events = await this.prisma.calendarEvent.findMany({
      where: {
        calendarId: { in: calendarIds },
        status: { not: 'CANCELLED' },
        startTime: { gte: new Date() },
      },
      include: {
        calendar: { select: { id: true, name: true, color: true } },
        _count: { select: { attendees: true } },
      },
      orderBy: { startTime: 'asc' },
      take: limit,
    });

    return events.map(this.formatEvent);
  }

  async getInvitations(userId: string) {
    const attendees = await this.prisma.eventAttendee.findMany({
      where: { userId, rsvpStatus: 'PENDING' },
      include: {
        event: {
          include: {
            calendar: { select: { id: true, name: true, color: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return attendees.map(a => ({
      ...a,
      event: this.formatEvent(a.event as any),
    }));
  }

  async getPendingInvitationCount(userId: string): Promise<number> {
    return this.prisma.eventAttendee.count({
      where: { userId, rsvpStatus: 'PENDING' },
    });
  }

  // ───────────── Duplicate ─────────────

  async duplicateEvent(userId: string, eventId: string) {
    const event = await this.prisma.calendarEvent.findUnique({
      where: { id: eventId },
      include: {
        calendar: { select: { ownerId: true } },
        reminders: true,
      },
    });
    if (!event) throw BusinessException.notFound('事件不存在');
    if (event.creatorId !== userId && event.calendar.ownerId !== userId) {
      throw BusinessException.forbidden('无权复制此事件');
    }

    // 时间顺延一天
    const newStart = new Date(event.startTime);
    newStart.setDate(newStart.getDate() + 1);
    const newEnd = new Date(event.endTime);
    newEnd.setDate(newEnd.getDate() + 1);

    const duplicated = await this.prisma.calendarEvent.create({
      data: {
        calendarId: event.calendarId,
        title: `${event.title} (副本)`,
        description: event.description,
        location: event.location,
        startTime: newStart,
        endTime: newEnd,
        isAllDay: event.isAllDay,
        recurrenceRule: event.recurrenceRule,
        color: event.color,
        category: event.category,
        status: 'CONFIRMED',
        priority: event.priority,
        creatorId: userId,
        attendees: {
          create: { userId, role: 'ORGANIZER', rsvpStatus: 'ACCEPTED' },
        },
        reminders: event.reminders.length ? {
          createMany: {
            data: event.reminders.map(r => ({
              type: r.type,
              minutesBefore: r.minutesBefore,
            })),
          },
        } : undefined,
      },
      include: {
        calendar: { select: { id: true, name: true, color: true } },
        attendees: true,
        reminders: true,
      },
    });

    return this.formatEvent(duplicated);
  }

  // ───────────── Conflict Detection ─────────────

  async detectConflicts(
    calendarId: string,
    startTime: Date,
    endTime: Date,
    excludeEventId?: string,
  ): Promise<Array<{ id: string; title: string; startTime: Date; endTime: Date }>> {
    const where: any = {
      calendarId,
      status: { not: 'CANCELLED' },
      // 时间段重叠: existingStart < newEnd AND existingEnd > newStart
      startTime: { lt: endTime },
      endTime: { gt: startTime },
    };
    if (excludeEventId) {
      where.id = { not: excludeEventId };
    }

    return this.prisma.calendarEvent.findMany({
      where,
      select: { id: true, title: true, startTime: true, endTime: true },
      orderBy: { startTime: 'asc' },
      take: 5,
    });
  }

  // ───────────── Admin ─────────────

  async adminGetCalendars() {
    return this.prisma.calendar.findMany({
      include: { _count: { select: { events: true } } },
      orderBy: [{ createdAt: 'desc' }],
    });
  }

  async adminDeleteCalendar(calendarId: string) {
    const calendar = await this.prisma.calendar.findUnique({ where: { id: calendarId } });
    if (!calendar) throw BusinessException.notFound('日历不存在');
    await this.prisma.calendar.delete({ where: { id: calendarId } });
    return { success: true };
  }

  async adminGetEvents(query: EventQueryDto) {
    const page = Number(query.page) || 1;
    const pageSize = Math.min(Number(query.pageSize) || 20, 100);
    const where: any = {};

    if (query.calendarId) where.calendarId = query.calendarId;
    if (query.category) where.category = query.category;
    if (query.status) where.status = query.status;
    if (query.startDate || query.endDate) {
      if (query.startDate) where.endTime = { gte: new Date(query.startDate) };
      if (query.endDate) where.startTime = { ...(where.startTime || {}), lte: new Date(query.endDate) };
    }
    if (query.search) {
      where.OR = [
        { title: { contains: query.search } },
        { location: { contains: query.search } },
      ];
    }

    const [total, items] = await Promise.all([
      this.prisma.calendarEvent.count({ where }),
      this.prisma.calendarEvent.findMany({
        where,
        include: {
          calendar: { select: { id: true, name: true, color: true, ownerId: true } },
          _count: { select: { attendees: true } },
        },
        orderBy: { startTime: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return { items: items.map(this.formatEvent), total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
  }

  async adminDeleteEvent(eventId: string) {
    await this.prisma.calendarEvent.delete({ where: { id: eventId } });
    return { success: true };
  }

  async adminGetEventById(eventId: string) {
    const event = await this.prisma.calendarEvent.findUnique({
      where: { id: eventId },
      include: {
        calendar: { select: { id: true, name: true, color: true, ownerId: true } },
        attendees: true,
        reminders: true,
      },
    });
    if (!event) throw BusinessException.notFound('事件不存在');
    return this.formatEvent(event);
  }

  async batchUpdateEventStatus(eventIds: string[], status: string) {
    const validStatuses = ['CONFIRMED', 'TENTATIVE', 'CANCELLED'];
    if (!validStatuses.includes(status)) throw BusinessException.badRequest('无效状态');
    await this.prisma.calendarEvent.updateMany({
      where: { id: { in: eventIds } },
      data: { status: status as any },
    });
    return { success: true, count: eventIds.length };
  }

  async quickUpdateEventStatus(userId: string, eventId: string, status: string) {
    const event = await this.prisma.calendarEvent.findUnique({
      where: { id: eventId },
      include: { calendar: { select: { ownerId: true } } },
    });
    if (!event) throw BusinessException.notFound('事件不存在');
    if (event.creatorId !== userId && event.calendar.ownerId !== userId) {
      throw BusinessException.forbidden('无权修改此事件');
    }
    const validStatuses = ['CONFIRMED', 'TENTATIVE', 'CANCELLED'];
    if (!validStatuses.includes(status)) throw BusinessException.badRequest('无效状态');
    return this.prisma.calendarEvent.update({
      where: { id: eventId },
      data: { status: status as any },
      include: { calendar: { select: { id: true, name: true, color: true } } },
    });
  }

  async getStats() {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);
    const weekEnd = new Date();
    weekEnd.setDate(weekEnd.getDate() + 7);

    const [totalCalendars, totalEvents, todayEvents, weekEvents, pendingRsvp] = await Promise.all([
      this.prisma.calendar.count(),
      this.prisma.calendarEvent.count(),
      this.prisma.calendarEvent.count({
        where: { startTime: { lte: todayEnd }, endTime: { gte: todayStart }, status: { not: 'CANCELLED' } },
      }),
      this.prisma.calendarEvent.count({
        where: { startTime: { gte: todayStart, lte: weekEnd }, status: { not: 'CANCELLED' } },
      }),
      this.prisma.eventAttendee.count({ where: { rsvpStatus: 'PENDING' } }),
    ]);

    // 分类分布
    const categoryGroups = await this.prisma.calendarEvent.groupBy({
      by: ['category'],
      _count: { id: true },
    });
    const categoryBreakdown: Record<string, number> = {};
    for (const g of categoryGroups) {
      categoryBreakdown[g.category] = g._count.id;
    }

    return { totalCalendars, totalEvents, todayEvents, weekEvents, pendingRsvp, categoryBreakdown };
  }

  // ───────────── Internal ─────────────

  private async getAccessibleCalendarIds(userId: string, filterId?: string): Promise<string[]> {
    const where: any = {
      OR: [
        { ownerId: userId },
        { isPublic: true },
      ],
    };
    if (filterId) where.id = filterId;

    const calendars = await this.prisma.calendar.findMany({
      where,
      select: { id: true },
    });
    return calendars.map(c => c.id);
  }

  private formatEvent(event: any): any {
    return {
      ...event,
      recurrenceRule: event.recurrenceRule ? JSON.parse(event.recurrenceRule) : null,
    };
  }
}
