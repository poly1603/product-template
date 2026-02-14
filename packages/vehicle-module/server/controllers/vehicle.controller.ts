import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '@product/core';
import { JwtAuthGuard } from '@product/server-common';
import { VehicleService } from '../services/vehicle.service';

@Controller('vehicles')
@UseGuards(JwtAuthGuard)
export class VehicleController {
  constructor(private readonly service: VehicleService) {}

  @Get()
  async findAll() { return this.service.findAll(); }
  @Post()
  async create(@Body() body: any) { return this.service.create(body); }
  @Put(':id')
  async update(@Param('id') id: string, @Body() body: any) { return this.service.update(id, body); }
  @Delete(':id')
  async remove(@Param('id') id: string) { await this.service.remove(id); return { success: true }; }

  @Post('book')
  async book(@CurrentUser('id') userId: string, @Body() body: any) { return this.service.book(userId, body); }
  @Get('bookings')
  async getBookings(@CurrentUser('id') userId: string, @Query() q: any) { return this.service.findBookings({ userId: q.all ? undefined : userId, status: q.status, page: q.page ? +q.page : undefined, pageSize: q.pageSize ? +q.pageSize : undefined }); }
  @Post('bookings/:id/approve')
  async approve(@Param('id') id: string, @CurrentUser('id') userId: string) { return this.service.approveBooking(id, userId); }
  @Post('bookings/:id/reject')
  async reject(@Param('id') id: string) { return this.service.rejectBooking(id); }

  @Get('maintenance')
  async getMaintenances(@Query() q: any) { return this.service.findMaintenances({ vehicleId: q.vehicleId, page: q.page ? +q.page : undefined, pageSize: q.pageSize ? +q.pageSize : undefined }); }
  @Post('maintenance')
  async addMaintenance(@Body() body: any) { return this.service.addMaintenance(body); }
  @Put('maintenance/:id')
  async updateMaintenance(@Param('id') id: string, @Body() body: any) { return this.service.updateMaintenance(id, body); }
  @Delete('maintenance/:id')
  async removeMaintenance(@Param('id') id: string) { await this.service.removeMaintenance(id); return { success: true }; }
}
