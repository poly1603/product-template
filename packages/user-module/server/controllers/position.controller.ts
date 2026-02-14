import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '@product/server-common';
import { PositionService } from '../services/position.service';

@UseGuards(JwtAuthGuard)
@Controller('position')
export class PositionController {
  constructor(private readonly positionService: PositionService) {}

  @Get('tree')
  async getTree(@Query('search') search?: string) {
    return this.positionService.findAll(search);
  }

  @Get('flat')
  async findAllFlat() {
    return this.positionService.findAllFlat();
  }

  @Get('stats')
  async getStats() {
    return this.positionService.getStats();
  }

  @Get(':id')
  async findById(@Param('id') id: string) {
    return this.positionService.findById(id);
  }

  @Get(':id/delete-info')
  async getDeleteInfo(@Param('id') id: string) {
    return this.positionService.getDeleteInfo(id);
  }

  @Get(':id/users')
  async getPositionUsers(@Param('id') id: string) {
    return this.positionService.getPositionUsers(id);
  }

  @Post()
  async create(
    @Body()
    data: {
      name: string;
      code: string;
      parentId?: string;
      description?: string;
      sort?: number;
      grade?: number;
      status?: 'ACTIVE' | 'INACTIVE';
    },
  ) {
    return this.positionService.create({
      name: data.name,
      code: data.code,
      parentId: data.parentId,
      description: data.description,
      sortOrder: data.sort ?? 0,
      grade: data.grade,
    });
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body()
    data: {
      name?: string;
      code?: string;
      parentId?: string;
      description?: string;
      sort?: number;
      grade?: number;
      status?: 'ACTIVE' | 'INACTIVE';
    },
  ) {
    return this.positionService.update(id, {
      name: data.name,
      code: data.code,
      parentId: data.parentId,
      description: data.description,
      sortOrder: data.sort,
      grade: data.grade,
      isEnabled: data.status === 'ACTIVE' ? true : data.status === 'INACTIVE' ? false : undefined,
    });
  }

  @Delete(':id')
  async delete(@Param('id') id: string) {
    return this.positionService.delete(id);
  }

  @Post(':id/users')
  async assignUser(
    @Param('id') id: string,
    @Body() data: { userId: string; isPrimary?: boolean },
  ) {
    return this.positionService.assignUser(id, data.userId, data.isPrimary);
  }

  @Delete(':id/users/:userId')
  async removeUser(@Param('id') id: string, @Param('userId') userId: string) {
    return this.positionService.removeUser(id, userId);
  }
}
