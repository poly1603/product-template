import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '@product/core';
import { JwtAuthGuard } from '@product/server-common';
import { DocFolderService } from '../services/doc-folder.service';
import { DocumentService } from '../services/document.service';

@Controller('documents')
@UseGuards(JwtAuthGuard)
export class DocumentController {
  constructor(private readonly folderService: DocFolderService, private readonly docService: DocumentService) {}

  @Get('folders')
  async getFolders(@CurrentUser('id') userId: string, @Query('parentId') parentId?: string) { return this.folderService.findByParent(parentId || null, userId); }
  @Get('folders/tree')
  async getFolderTree(@CurrentUser('id') userId: string) { return this.folderService.getTree(userId); }
  @Post('folders')
  async createFolder(@CurrentUser('id') userId: string, @Body() body: any) { return this.folderService.create({ ...body, ownerId: userId }); }
  @Put('folders/:id')
  async updateFolder(@Param('id') id: string, @Body() body: any) { return this.folderService.update(id, body); }
  @Delete('folders/:id')
  async deleteFolder(@Param('id') id: string) { await this.folderService.remove(id); return { success: true }; }

  @Post()
  async createDoc(@CurrentUser('id') userId: string, @Body() body: any) { return this.docService.create({ ...body, ownerId: userId }); }
  @Get()
  async getDocs(@CurrentUser('id') userId: string, @Query() q: any) {
    if (q.deleted === 'true') return this.docService.findDeleted(userId, { page: q.page ? Number(q.page) : undefined, pageSize: q.pageSize ? Number(q.pageSize) : undefined });
    return this.docService.findByFolder(q.folderId || null, userId, { page: q.page ? Number(q.page) : undefined, pageSize: q.pageSize ? Number(q.pageSize) : undefined });
  }
  @Get(':id')
  async getDoc(@Param('id') id: string) { return this.docService.findById(id); }
  @Put(':id')
  async updateDoc(@Param('id') id: string, @CurrentUser('id') userId: string, @Body() body: any) { return this.docService.update(id, userId, body); }
  @Delete(':id')
  async deleteDoc(@Param('id') id: string) { return this.docService.softDelete(id); }
  @Post(':id/restore')
  async restoreDoc(@Param('id') id: string) { return this.docService.restore(id); }
  @Delete(':id/permanent')
  async permanentDelete(@Param('id') id: string) { await this.docService.permanentDelete(id); return { success: true }; }
  @Post(':id/share')
  async shareDoc(@Param('id') id: string, @Body() body: { userId: string; permission: string }) { return this.docService.share(id, body.userId, body.permission); }
}
