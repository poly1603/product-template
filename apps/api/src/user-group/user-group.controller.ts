import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UserGroupService } from './user-group.service';

@UseGuards(JwtAuthGuard)
@Controller('user-group')
export class UserGroupController {
  constructor(private readonly groupService: UserGroupService) {}

  @Get()
  async findAll(
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('search') search?: string
  ) {
    const p = page ? parseInt(page, 10) : 1;
    const ps = pageSize ? parseInt(pageSize, 10) : 10;
    const result = await this.groupService.findAllPaged(p, ps, search);
    return {
      ...result,
      items: result.items.map((item: any) => this.transformResponse(item))
    };
  }

  @Get('all')
  async getAll() {
    const items = await this.groupService.findAll();
    return items.map((item: any) => this.transformResponse(item));
  }

  @Get(':id')
  async findById(@Param('id') id: string) {
    const result = await this.groupService.findById(id);
    return this.transformResponse(result);
  }

  @Post()
  async create(@Body() data: {
    name: string;
    code: string;
    description?: string;
    permissions?: any;
    sort?: number;
    isDefault?: boolean;
    status?: 'ACTIVE' | 'INACTIVE';
  }) {
    const result = await this.groupService.create({
      name: data.name,
      code: data.code,
      description: data.description,
      permissions: Array.isArray(data.permissions) ? JSON.stringify(data.permissions) : data.permissions,
      sortOrder: data.sort ?? 0,
      isDefault: data.isDefault ?? false,
      isEnabled: data.status === 'INACTIVE' ? false : true
    });
    return this.transformResponse(result);
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() data: {
    name?: string;
    code?: string;
    description?: string;
    permissions?: any;
    sort?: number;
    isDefault?: boolean;
    status?: 'ACTIVE' | 'INACTIVE';
  }) {
    const updateData: any = {};
    if (data.name !== undefined) updateData.name = data.name;
    if (data.code !== undefined) updateData.code = data.code;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.permissions !== undefined) {
      updateData.permissions = Array.isArray(data.permissions) ? JSON.stringify(data.permissions) : data.permissions;
    }
    if (data.sort !== undefined) updateData.sortOrder = data.sort;
    if (data.isDefault !== undefined) updateData.isDefault = data.isDefault;
    if (data.status !== undefined) {
      updateData.isEnabled = data.status === 'ACTIVE';
    }
    const result = await this.groupService.update(id, updateData);
    return this.transformResponse(result);
  }

  // 转换响应格式，将 isEnabled 转为 status
  private transformResponse(item: any) {
    if (!item) return item;
    const { isEnabled, sortOrder, ...rest } = item;
    return {
      ...rest,
      sort: sortOrder,
      status: isEnabled ? 'ACTIVE' : 'INACTIVE'
    };
  }

  @Delete(':id')
  async delete(@Param('id') id: string) {
    return this.groupService.delete(id);
  }
}
