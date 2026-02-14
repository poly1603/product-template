import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '@product/server-common';
import { OrganizationService } from '../services/organization.service';

@UseGuards(JwtAuthGuard)
@Controller('organization')
export class OrganizationController {
  constructor(private readonly orgService: OrganizationService) {}

  @Get('tree')
  async getTree() {
    return this.orgService.findAll();
  }

  @Get('flat')
  async findAllFlat() {
    return this.orgService.findAllFlat();
  }

  @Get(':id')
  async findById(@Param('id') id: string) {
    return this.orgService.findById(id);
  }

  @Post()
  async create(@Body() data: { name: string; code?: string; parentId?: string; leaderId?: string; description?: string; sort?: number; status?: 'ACTIVE' | 'INACTIVE' }) {
    return this.orgService.create({
      name: data.name, code: data.code, parentId: data.parentId, leaderId: data.leaderId,
      description: data.description, sortOrder: data.sort ?? 0,
    });
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() data: { name?: string; code?: string; parentId?: string; leaderId?: string | null; description?: string; sort?: number; status?: 'ACTIVE' | 'INACTIVE' }) {
    return this.orgService.update(id, {
      name: data.name, code: data.code, parentId: data.parentId, leaderId: data.leaderId,
      description: data.description, sortOrder: data.sort,
      isEnabled: data.status === 'ACTIVE' ? true : data.status === 'INACTIVE' ? false : undefined,
    });
  }

  @Get(':id/delete-info')
  async getDeleteInfo(@Param('id') id: string) {
    return this.orgService.getDeleteInfo(id);
  }

  @Delete(':id')
  async delete(@Param('id') id: string) {
    return this.orgService.delete(id);
  }
}
