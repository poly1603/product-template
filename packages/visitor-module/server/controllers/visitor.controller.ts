import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards, Req } from '@nestjs/common';
import { JwtAuthGuard } from '@product/server-common';
import { VisitorService } from '../services/visitor.service';

@Controller('visitor')
@UseGuards(JwtAuthGuard)
export class VisitorController {
  constructor(private readonly svc: VisitorService) {}

  /* ── Registrations ── */
  @Get('registrations')
  findAll(@Query() q: any) { return this.svc.findAllRegistrations(q); }
  @Post('registrations')
  create(@Body() body: any) { return this.svc.createRegistration(body); }
  @Put('registrations/:id')
  update(@Param('id') id: string, @Body() body: any) { return this.svc.updateRegistration(id, body); }
  @Delete('registrations/:id')
  remove(@Param('id') id: string) { return this.svc.deleteRegistration(id); }
  @Post('registrations/:id/approve')
  approve(@Param('id') id: string, @Body() body: any, @Req() req: any) {
    return this.svc.approveRegistration(id, req.user?.id || body.approvedBy, body.approved);
  }

  /* ── Check In / Out ── */
  @Post('registrations/:id/checkin')
  checkIn(@Param('id') id: string, @Body() body: any) { return this.svc.checkIn(id, body); }
  @Post('records/:id/checkout')
  checkOut(@Param('id') id: string) { return this.svc.checkOut(id); }

  /* ── Records ── */
  @Get('records')
  findRecords(@Query() q: any) { return this.svc.findAllRecords(q); }

  /* ── Blacklist ── */
  @Get('blacklist')
  findBlacklist(@Query() q: any) { return this.svc.findAllBlacklist(q); }
  @Post('blacklist')
  createBlacklist(@Body() body: any) { return this.svc.createBlacklist(body); }
  @Put('blacklist/:id')
  updateBlacklist(@Param('id') id: string, @Body() body: any) { return this.svc.updateBlacklist(id, body); }
  @Delete('blacklist/:id')
  deleteBlacklist(@Param('id') id: string) { return this.svc.deleteBlacklist(id); }
}
