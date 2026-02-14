import { Controller, Get, Post, Param, Body, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '@product/core';
import { JwtAuthGuard } from '@product/server-common';
import { HrAffairsService } from '../services/hr-affairs.service';

@Controller('hr')
@UseGuards(JwtAuthGuard)
export class HrAffairsController {
  constructor(private readonly service: HrAffairsService) {}

  // ===== 转正 =====
  @Post('confirmation')
  createConfirmation(@CurrentUser('id') userId: string, @Body() dto: any) { return this.service.createConfirmation(userId, dto); }

  @Get('confirmation/mine')
  getMyConfirmations(@CurrentUser('id') userId: string, @Query() query: any) { return this.service.getMyConfirmations(userId, query); }

  @Get('confirmation/:id')
  getConfirmationDetail(@Param('id') id: string) { return this.service.getConfirmationDetail(id); }

  @Post('confirmation/:id/cancel')
  cancelConfirmation(@CurrentUser('id') userId: string, @Param('id') id: string) { return this.service.cancelConfirmation(userId, id); }

  // ===== 离职 =====
  @Post('resignation')
  createResignation(@CurrentUser('id') userId: string, @Body() dto: any) { return this.service.createResignation(userId, dto); }

  @Get('resignation/mine')
  getMyResignations(@CurrentUser('id') userId: string, @Query() query: any) { return this.service.getMyResignations(userId, query); }

  @Get('resignation/:id')
  getResignationDetail(@Param('id') id: string) { return this.service.getResignationDetail(id); }

  @Post('resignation/:id/cancel')
  cancelResignation(@CurrentUser('id') userId: string, @Param('id') id: string) { return this.service.cancelResignation(userId, id); }
}
