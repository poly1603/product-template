import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';
import { BusinessException } from '@product/core';

@Injectable()
export class KnowledgeService {
  constructor(private readonly prisma: PrismaService & Record<string, any>) {}

  // ── 分类 ──
  async findAllCategories() { return this.prisma.knowledgeCategory.findMany({ include: { _count: { select: { articles: true } } }, orderBy: { sortOrder: 'asc' } }); }
  async createCategory(data: { name: string; code: string; parentId?: string; icon?: string }) { return this.prisma.knowledgeCategory.create({ data: data as any }); }
  async updateCategory(id: string, data: any) { return this.prisma.knowledgeCategory.update({ where: { id }, data }); }
  async deleteCategory(id: string) { await this.prisma.knowledgeCategory.delete({ where: { id } }); }

  // ── 文章 ──
  async findArticles(query: { categoryId?: string; keyword?: string; status?: string; page?: number; pageSize?: number }) {
    const page = query.page || 1; const pageSize = query.pageSize || 20;
    const where: any = {};
    if (query.status) where.status = query.status; else where.status = 'PUBLISHED';
    if (query.categoryId) where.categoryId = query.categoryId;
    if (query.keyword) where.OR = [{ title: { contains: query.keyword } }, { tags: { contains: query.keyword } }];
    const [items, total] = await Promise.all([
      this.prisma.knowledgeArticle.findMany({ where, include: { category: true }, orderBy: [{ isTop: 'desc' }, { publishedAt: 'desc' }], skip: (page - 1) * pageSize, take: pageSize }),
      this.prisma.knowledgeArticle.count({ where }),
    ]);
    return { items, total, page, pageSize };
  }

  async findArticleById(id: string) {
    const a = await this.prisma.knowledgeArticle.findUnique({ where: { id }, include: { category: true, comments: { orderBy: { createdAt: 'desc' }, take: 50 }, _count: { select: { favorites: true, comments: true } } } });
    if (!a) throw BusinessException.notFound('文章不存在');
    await this.prisma.knowledgeArticle.update({ where: { id }, data: { viewCount: { increment: 1 } } });
    return a;
  }

  async createArticle(data: { title: string; content: string; summary?: string; categoryId?: string; authorId: string; tags?: string; status?: string }) {
    return this.prisma.knowledgeArticle.create({ data: { title: data.title, content: data.content, summary: data.summary, categoryId: data.categoryId, authorId: data.authorId, tags: data.tags, status: (data.status || 'DRAFT') as any, publishedAt: data.status === 'PUBLISHED' ? new Date() : undefined } });
  }

  async updateArticle(id: string, data: any) {
    if (data.status === 'PUBLISHED') data.publishedAt = new Date();
    return this.prisma.knowledgeArticle.update({ where: { id }, data });
  }

  async deleteArticle(id: string) { await this.prisma.knowledgeArticle.delete({ where: { id } }); }

  // ── 评论 ──
  async addComment(articleId: string, userId: string, content: string, parentId?: string) {
    return this.prisma.articleComment.create({ data: { articleId, userId, content, parentId } });
  }

  // ── 收藏 ──
  async toggleFavorite(articleId: string, userId: string) {
    const existing = await this.prisma.articleFavorite.findUnique({ where: { articleId_userId: { articleId, userId } } });
    if (existing) { await this.prisma.articleFavorite.delete({ where: { id: existing.id } }); return { favorited: false }; }
    await this.prisma.articleFavorite.create({ data: { articleId, userId } });
    return { favorited: true };
  }

  async findMyFavorites(userId: string, query: { page?: number; pageSize?: number }) {
    const page = query.page || 1; const pageSize = query.pageSize || 20;
    const [items, total] = await Promise.all([
      this.prisma.articleFavorite.findMany({ where: { userId }, include: { article: { include: { category: true } } }, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
      this.prisma.articleFavorite.count({ where: { userId } }),
    ]);
    return { items, total, page, pageSize };
  }
}
