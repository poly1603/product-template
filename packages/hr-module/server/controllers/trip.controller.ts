import { Controller, Get, Post, Param, Body, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '@product/core';
import { JwtAuthGuard } from '@product/server-common';
import { TripService } from '../services/trip.service';

@Controller('hr')
@UseGuards(JwtAuthGuard)
export class TripController {
  constructor(private readonly service: TripService) {}

  // ===== 出差 =====
  @Post('business-trip')
  createBusinessTrip(@CurrentUser('id') userId: string, @Body() dto: any) { return this.service.createBusinessTrip(userId, dto); }

  @Get('business-trip/mine')
  getMyBusinessTrips(@CurrentUser('id') userId: string, @Query() query: any) { return this.service.getMyBusinessTrips(userId, query); }

  @Get('business-trip/:id')
  getBusinessTripDetail(@Param('id') id: string) { return this.service.getBusinessTripDetail(id); }

  @Post('business-trip/:id/cancel')
  cancelBusinessTrip(@CurrentUser('id') userId: string, @Param('id') id: string) { return this.service.cancelBusinessTrip(userId, id); }

  // ===== 外出 =====
  @Post('going-out')
  createGoingOut(@CurrentUser('id') userId: string, @Body() dto: any) { return this.service.createGoingOut(userId, dto); }

  @Get('going-out/mine')
  getMyGoingOuts(@CurrentUser('id') userId: string, @Query() query: any) { return this.service.getMyGoingOuts(userId, query); }

  @Get('going-out/:id')
  getGoingOutDetail(@Param('id') id: string) { return this.service.getGoingOutDetail(id); }

  @Post('going-out/:id/cancel')
  cancelGoingOut(@CurrentUser('id') userId: string, @Param('id') id: string) { return this.service.cancelGoingOut(userId, id); }
}
