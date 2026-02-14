import { Controller, Get, Post, Put, Param, Body, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '@product/core';
import { JwtAuthGuard } from '@product/server-common';
import { ExpenseCategoryService } from '../services/expense-category.service';
import { ExpenseReportService } from '../services/expense-report.service';

@Controller('expense')
@UseGuards(JwtAuthGuard)
export class ExpenseController {
  constructor(private readonly catService: ExpenseCategoryService, private readonly reportService: ExpenseReportService) {}

  @Get('categories')
  async getCategories() { return this.catService.findAll(); }
  @Post('categories')
  async createCategory(@Body() body: any) { return this.catService.create(body); }
  @Put('categories/:id')
  async updateCategory(@Param('id') id: string, @Body() body: any) { return this.catService.update(id, body); }

  @Post('reports')
  async createReport(@CurrentUser('id') userId: string, @Body() body: any) { return this.reportService.create(userId, body); }
  @Post('reports/:id/submit')
  async submitReport(@Param('id') id: string, @CurrentUser('id') userId: string) { return this.reportService.submit(id, userId); }
  @Get('reports')
  async getMyReports(@CurrentUser('id') userId: string, @Query() q: any) { return this.reportService.findByUser(userId, { status: q.status, page: q.page ? Number(q.page) : undefined, pageSize: q.pageSize ? Number(q.pageSize) : undefined }); }
  @Get('reports/:id')
  async getReport(@Param('id') id: string) { return this.reportService.findById(id); }
  @Post('reports/:id/approve')
  async approve(@Param('id') id: string) { return this.reportService.approve(id); }
  @Post('reports/:id/reject')
  async reject(@Param('id') id: string, @Body() body: { reason: string }) { return this.reportService.reject(id, body.reason); }
}