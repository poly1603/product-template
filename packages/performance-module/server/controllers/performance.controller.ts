import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '@product/server-common';
import { PerformanceService } from '../services/performance.service';

@Controller('performance')
@UseGuards(JwtAuthGuard)
export class PerformanceController {
  constructor(private readonly svc: PerformanceService) {}

  @Get('cycles')
  findCycles(@Query() q: any) { return this.svc.findAllCycles(q); }
  @Post('cycles')
  createCycle(@Body() body: any) { return this.svc.createCycle(body); }
  @Put('cycles/:id')
  updateCycle(@Param('id') id: string, @Body() body: any) { return this.svc.updateCycle(id, body); }
  @Delete('cycles/:id')
  deleteCycle(@Param('id') id: string) { return this.svc.deleteCycle(id); }

  @Get('kpis')
  findKpis(@Query() q: any) { return this.svc.findAllKpis(q); }
  @Post('kpis')
  createKpi(@Body() body: any) { return this.svc.createKpi(body); }
  @Put('kpis/:id')
  updateKpi(@Param('id') id: string, @Body() body: any) { return this.svc.updateKpi(id, body); }
  @Delete('kpis/:id')
  deleteKpi(@Param('id') id: string) { return this.svc.deleteKpi(id); }

  @Get('reviews')
  findReviews(@Query() q: any) { return this.svc.findReviews(q); }
  @Post('reviews')
  createReview(@Body() body: any) { return this.svc.createReview(body); }
  @Put('reviews/:id')
  updateReview(@Param('id') id: string, @Body() body: any) { return this.svc.updateReview(id, body); }
  @Delete('reviews/:id')
  deleteReview(@Param('id') id: string) { return this.svc.deleteReview(id); }

  @Post('reviews/:id/scores')
  submitScores(@Param('id') id: string, @Body() body: any) { return this.svc.submitScores(id, body.scores); }
}
