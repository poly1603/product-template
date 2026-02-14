import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '@product/server-common';
import { UsersService, type UserListQuery, type CreateUserDto, type UpdateUserDto } from '../services/users.service';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  async findAll(
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('search') search?: string,
    @Query('role') role?: 'ADMIN' | 'USER',
    @Query('status') status?: 'ACTIVE' | 'INACTIVE' | 'BANNED',
    @Query('organizationId') organizationId?: string,
    @Query('groupId') groupId?: string,
    @Query('sortBy') sortBy?: string,
    @Query('sortOrder') sortOrder?: 'asc' | 'desc',
  ) {
    const query: UserListQuery = {
      page: page ? parseInt(page, 10) : 1,
      pageSize: pageSize ? parseInt(pageSize, 10) : 10,
      search, role, status, organizationId, groupId, sortBy, sortOrder,
    };
    return this.usersService.findAll(query);
  }

  @Get('stats')
  async getStats() {
    return this.usersService.getStats();
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.usersService.findById(id);
  }

  @Get(':id/manager')
  async getManager(@Param('id') id: string) {
    return this.usersService.getManager(id);
  }

  @Get(':id/subordinates')
  async getSubordinates(@Param('id') id: string) {
    return this.usersService.getSubordinates(id);
  }

  @Get(':id/approval-chain')
  async getApprovalChain(@Param('id') id: string) {
    return this.usersService.getApprovalChain(id);
  }

  @Post()
  async create(@Body() dto: CreateUserDto) {
    return this.usersService.create(dto);
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() dto: UpdateUserDto) {
    return this.usersService.update(id, dto);
  }

  @Delete(':id')
  async delete(@Param('id') id: string) {
    return this.usersService.delete(id);
  }
}
