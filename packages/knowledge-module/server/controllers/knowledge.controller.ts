import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '@product/core';
import { JwtAuthGuard } from '@product/server-common';
import { KnowledgeService } from '../services/knowledge.service';

@Controller('knowledge')
@UseGuards(JwtAuthGuard)
export class KnowledgeController {
  constructor(private readonly service: KnowledgeService) {}

  // 分类
  @Get('categories')
  async getCategories() { return this.service.findAllCategories(); }
  @Post('categories')
  async createCategory(@Body() body: any) { return this.service.createCategory(body); }
  @Put('categories/:id')
  async updateCategory(@Param('id') id: string, @Body() body: any) { return this.service.updateCategory(id, body); }
  @Delete('categories/:id')
  async deleteCategory(@Param('id') id: string) { await this.service.deleteCategory(id); return { success: true }; }

  // 文章
  @Get('articles')
  async getArticles(@Query() q: any) { return this.service.findArticles({ categoryId: q.categoryId, keyword: q.keyword, status: q.status, page: q.page ? +q.page : undefined, pageSize: q.pageSize ? +q.pageSize : undefined }); }
  @Post('articles')
  async createArticle(@CurrentUser('id') userId: string, @Body() body: any) { return this.service.createArticle({ ...body, authorId: userId }); }
  @Get('articles/:id')
  async getArticle(@Param('id') id: string) { return this.service.findArticleById(id); }
  @Put('articles/:id')
  async updateArticle(@Param('id') id: string, @Body() body: any) { return this.service.updateArticle(id, body); }
  @Delete('articles/:id')
  async deleteArticle(@Param('id') id: string) { await this.service.deleteArticle(id); return { success: true }; }

  // 评论
  @Post('articles/:id/comments')
  async addComment(@Param('id') id: string, @CurrentUser('id') userId: string, @Body() body: { content: string; parentId?: string }) { return this.service.addComment(id, userId, body.content, body.parentId); }

  // 收藏
  @Post('articles/:id/favorite')
  async toggleFavorite(@Param('id') id: string, @CurrentUser('id') userId: string) { return this.service.toggleFavorite(id, userId); }
  @Get('favorites')
  async getMyFavorites(@CurrentUser('id') userId: string, @Query() q: any) { return this.service.findMyFavorites(userId, { page: q.page ? +q.page : undefined, pageSize: q.pageSize ? +q.pageSize : undefined }); }
}
