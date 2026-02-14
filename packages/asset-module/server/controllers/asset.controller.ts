import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '@product/core';
import { JwtAuthGuard } from '@product/server-common';
import { AssetService } from '../services/asset.service';

@Controller('assets')
@UseGuards(JwtAuthGuard)
export class AssetController {
  constructor(private readonly service: AssetService) {}

  // 分类
  @Get('categories')
  async getCategories() { return this.service.findAllCategories(); }
  @Post('categories')
  async createCategory(@Body() body: any) { return this.service.createCategory(body); }
  @Put('categories/:id')
  async updateCategory(@Param('id') id: string, @Body() body: any) { return this.service.updateCategory(id, body); }
  @Delete('categories/:id')
  async deleteCategory(@Param('id') id: string) { await this.service.deleteCategory(id); return { success: true }; }

  // 资产
  @Post()
  async create(@Body() body: any) { return this.service.create(body); }
  @Get()
  async findAll(@Query() q: any) { return this.service.findAll({ status: q.status, categoryId: q.categoryId, keyword: q.keyword, page: q.page ? +q.page : undefined, pageSize: q.pageSize ? +q.pageSize : undefined }); }
  @Get(':id')
  async findById(@Param('id') id: string) { return this.service.findById(id); }
  @Put(':id')
  async update(@Param('id') id: string, @Body() body: any) { return this.service.update(id, body); }
  @Delete(':id')
  async remove(@Param('id') id: string) { await this.service.remove(id); return { success: true }; }

  // 领用/归还
  @Get('allocations')
  async findAllAllocations(@Query() q: any) { return this.service.findAllAllocations({ page: q.page ? +q.page : undefined, pageSize: q.pageSize ? +q.pageSize : undefined }); }
  @Post('allocations/:id/return')
  async returnAsset(@Param('id') allocId: string, @CurrentUser('id') userId: string) { return this.service.returnByAllocation(allocId, userId); }
  @Post(':id/allocate')
  async allocate(@Param('id') id: string, @CurrentUser('id') userId: string, @Body() body: any) { return this.service.allocate(id, { ...body, operatorId: userId }); }
  @Get(':id/allocations')
  async getAllocations(@Param('id') id: string) { return this.service.getAllocations(id); }

  // 维保
  @Post(':id/maintenance')
  async addMaintenance(@Param('id') id: string, @Body() body: any) { return this.service.addMaintenance(id, body); }
}
