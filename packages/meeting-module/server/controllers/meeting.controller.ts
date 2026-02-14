import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '@product/core';
import { JwtAuthGuard } from '@product/server-common';
import { MeetingRoomService } from '../services/meeting-room.service';
import { MeetingBookingService } from '../services/meeting-booking.service';

@Controller('meeting')
@UseGuards(JwtAuthGuard)
export class MeetingController {
  constructor(private readonly roomService: MeetingRoomService, private readonly bookingService: MeetingBookingService) {}

  @Get('rooms')
  async getRooms() { return this.roomService.findAll(); }
  @Post('rooms')
  async createRoom(@Body() body: any) { return this.roomService.create(body); }
  @Put('rooms/:id')
  async updateRoom(@Param('id') id: string, @Body() body: any) { return this.roomService.update(id, body); }
  @Delete('rooms/:id')
  async deleteRoom(@Param('id') id: string) { await this.roomService.remove(id); return { success: true }; }

  @Post('bookings')
  async createBooking(@CurrentUser('id') userId: string, @Body() body: any) { return this.bookingService.create(userId, body); }
  @Get('bookings')
  async getMyBookings(@CurrentUser('id') userId: string, @Query() q: any) { return this.bookingService.findByUser(userId, { status: q.status, page: q.page ? Number(q.page) : undefined, pageSize: q.pageSize ? Number(q.pageSize) : undefined }); }
  @Post('bookings/:id/cancel')
  async cancelBooking(@Param('id') id: string, @CurrentUser('id') userId: string) { return this.bookingService.cancel(id, userId); }
  @Post('bookings/:id/minutes')
  async saveMinutes(@Param('id') id: string, @CurrentUser('id') userId: string, @Body() body: { content: string }) { return this.bookingService.saveMinutes(id, userId, body.content); }
  @Get('bookings/:id/minutes')
  async getMinutes(@Param('id') id: string) { return this.bookingService.getMinutes(id); }
}