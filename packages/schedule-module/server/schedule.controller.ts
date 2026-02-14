import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, Query, Req, UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '@product/server-common';
import {
  ScheduleService,
  CreateCalendarDto, UpdateCalendarDto,
  CreateEventDto, UpdateEventDto, EventQueryDto,
} from './schedule.service';

// ═══════════════════════════════════════════════════════════
// Admin Controller
// ═══════════════════════════════════════════════════════════

@Controller('admin/schedules')
@UseGuards(JwtAuthGuard)
export class AdminScheduleController {
  constructor(private readonly schedule: ScheduleService) {}

  @Get('stats')
  async getStats() {
    return this.schedule.getStats();
  }

  // ───── Admin Calendars ─────

  @Get('calendars')
  async getCalendars() {
    return this.schedule.adminGetCalendars();
  }

  @Delete('calendars/:id')
  async deleteCalendar(@Param('id') id: string) {
    return this.schedule.adminDeleteCalendar(id);
  }

  // ───── Admin Events ─────

  @Get('events')
  async getEvents(@Query() query: EventQueryDto) {
    return this.schedule.adminGetEvents(query);
  }

  @Delete('events/:id')
  async deleteEvent(@Param('id') id: string) {
    return this.schedule.adminDeleteEvent(id);
  }

  @Get('events/:id')
  async getEventById(@Param('id') id: string) {
    return this.schedule.adminGetEventById(id);
  }

  @Post('events/batch-status')
  async batchUpdateStatus(@Body() dto: { eventIds: string[]; status: string }) {
    return this.schedule.batchUpdateEventStatus(dto.eventIds, dto.status);
  }
}

// ═══════════════════════════════════════════════════════════
// User Controller
// ═══════════════════════════════════════════════════════════

@Controller('schedules')
@UseGuards(JwtAuthGuard)
export class UserScheduleController {
  constructor(private readonly schedule: ScheduleService) {}

  // ───── Calendars ─────

  @Get('calendars')
  async getCalendars(@Req() req: any) {
    return this.schedule.getCalendars(req.user.id);
  }

  @Post('calendars')
  async createCalendar(@Req() req: any, @Body() dto: CreateCalendarDto) {
    return this.schedule.createCalendar(req.user.id, dto);
  }

  @Patch('calendars/:id')
  async updateCalendar(@Req() req: any, @Param('id') id: string, @Body() dto: UpdateCalendarDto) {
    return this.schedule.updateCalendar(req.user.id, id, dto);
  }

  @Delete('calendars/:id')
  async deleteCalendar(@Req() req: any, @Param('id') id: string) {
    return this.schedule.deleteCalendar(req.user.id, id);
  }

  // ───── Events ─────

  @Get('events')
  async getEvents(@Req() req: any, @Query() query: EventQueryDto) {
    return this.schedule.getEvents(req.user.id, query);
  }

  @Get('events/:id')
  async getEventById(@Req() req: any, @Param('id') id: string) {
    return this.schedule.getEventById(req.user.id, id);
  }

  @Post('events')
  async createEvent(@Req() req: any, @Body() dto: CreateEventDto) {
    return this.schedule.createEvent(req.user.id, dto);
  }

  @Patch('events/:id')
  async updateEvent(@Req() req: any, @Param('id') id: string, @Body() dto: UpdateEventDto) {
    return this.schedule.updateEvent(req.user.id, id, dto);
  }

  @Delete('events/:id')
  async deleteEvent(@Req() req: any, @Param('id') id: string) {
    return this.schedule.deleteEvent(req.user.id, id);
  }

  @Post('events/:id/duplicate')
  async duplicateEvent(@Req() req: any, @Param('id') id: string) {
    return this.schedule.duplicateEvent(req.user.id, id);
  }

  @Patch('events/:id/status')
  async quickUpdateStatus(@Req() req: any, @Param('id') id: string, @Body() dto: { status: string }) {
    return this.schedule.quickUpdateEventStatus(req.user.id, id, dto.status);
  }

  // ───── Attendees ─────

  @Post('events/:id/attendees')
  async addAttendees(
    @Req() req: any,
    @Param('id') id: string,
    @Body() dto: { attendees: Array<{ userId: string; displayName?: string; role?: string }> },
  ) {
    return this.schedule.addAttendees(req.user.id, id, dto.attendees);
  }

  @Patch('events/:id/rsvp')
  async rsvp(
    @Req() req: any,
    @Param('id') id: string,
    @Body() dto: { status: 'ACCEPTED' | 'DECLINED' | 'TENTATIVE' },
  ) {
    return this.schedule.rsvp(req.user.id, id, dto.status);
  }

  @Delete('events/:eventId/attendees/:userId')
  async removeAttendee(
    @Req() req: any,
    @Param('eventId') eventId: string,
    @Param('userId') userId: string,
  ) {
    return this.schedule.removeAttendee(req.user.id, eventId, userId);
  }

  // ───── Reminders ─────

  @Post('events/:id/reminders')
  async setReminders(
    @Req() req: any,
    @Param('id') id: string,
    @Body() dto: { reminders: Array<{ type?: string; minutesBefore: number }> },
  ) {
    return this.schedule.setReminders(req.user.id, id, dto.reminders);
  }

  // ───── Convenience ─────

  @Get('today')
  async getTodayEvents(@Req() req: any) {
    return this.schedule.getTodayEvents(req.user.id);
  }

  @Get('upcoming')
  async getUpcomingEvents(@Req() req: any, @Query('limit') limit?: string) {
    return this.schedule.getUpcomingEvents(req.user.id, limit ? parseInt(limit, 10) : 10);
  }

  @Get('invitations')
  async getInvitations(@Req() req: any) {
    return this.schedule.getInvitations(req.user.id);
  }
}
