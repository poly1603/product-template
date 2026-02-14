import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '@product/core';
import { JwtAuthGuard } from '@product/server-common';
import { AddressBookService } from '../services/addressbook.service';

@Controller('addressbook')
@UseGuards(JwtAuthGuard)
export class AddressbookController {
  constructor(private readonly service: AddressBookService) {}

  // 联系人
  @Get('contacts')
  async getContacts(@CurrentUser('id') userId: string, @Query() q: any) { return this.service.findContacts(userId, { keyword: q.keyword, groupId: q.groupId, page: q.page ? +q.page : undefined, pageSize: q.pageSize ? +q.pageSize : undefined }); }
  @Post('contacts')
  async createContact(@CurrentUser('id') userId: string, @Body() body: any) { return this.service.createContact({ ...body, ownerId: userId }); }
  @Put('contacts/:id')
  async updateContact(@Param('id') id: string, @Body() body: any) { return this.service.updateContact(id, body); }
  @Delete('contacts/:id')
  async deleteContact(@Param('id') id: string) { await this.service.deleteContact(id); return { success: true }; }

  // 分组
  @Get('groups')
  async getGroups(@CurrentUser('id') userId: string) { return this.service.findGroups(userId); }
  @Post('groups')
  async createGroup(@CurrentUser('id') userId: string, @Body() body: any) { return this.service.createGroup({ name: body.name, ownerId: userId }); }
  @Put('groups/:id')
  async updateGroup(@Param('id') id: string, @Body() body: any) { return this.service.updateGroup(id, body); }
  @Delete('groups/:id')
  async deleteGroup(@Param('id') id: string) { await this.service.deleteGroup(id); return { success: true }; }

  @Post('groups/:gid/contacts/:cid')
  async addToGroup(@Param('gid') gid: string, @Param('cid') cid: string) { return this.service.addToGroup(gid, cid); }
  @Delete('groups/:gid/contacts/:cid')
  async removeFromGroup(@Param('gid') gid: string, @Param('cid') cid: string) { await this.service.removeFromGroup(gid, cid); return { success: true }; }
}
