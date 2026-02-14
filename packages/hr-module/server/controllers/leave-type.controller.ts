import { Controller, Get, Post, Patch, Delete, Param, Body, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '@product/server-common';
import { LeaveTypeService } from '../services/leave-type.service';

@Controller('hr/leave-types')
@UseGuards(JwtAuthGuard)
export class LeaveTypeController {
  constructor(private readonly service: LeaveTypeService) {}

  @Get()
  findAll() { return this.service.findAll(); }

  @Get('enabled')
  findEnabled() { return this.service.findEnabled(); }

  @Get(':id')
  findById(@Param('id') id: string) { return this.service.findById(id); }

  @Post()
  create(@Body() data: any) { return this.service.create(data); }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: any) { return this.service.update(id, data); }

  @Delete(':id')
  delete(@Param('id') id: string) { return this.service.delete(id); }
}
