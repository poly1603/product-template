import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';
import { BusinessException } from '@product/core';

@Injectable()
export class KnowledgeService {
  constructor(
    @Inject('PrismaService') private readonly prisma: PrismaService & Record<string, any>,
  ) {}

  // ── 分类 ──
  async findAllCategories() { return this.prisma.knowledgeCategory.findMany({ include: { _count: { select: { articles: true } } }, orderBy: { sortOrder: 'asc' } }); }
  async createCategory(data: { name: string; code?: string; parentId?: string | null; icon?: string }) {
    const codeRaw = (data as any)?.code;
    const code = codeRaw && String(codeRaw).trim()
      ? String(codeRaw).trim()
      : `cat_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    const payload: any = {
      name: String((data as any)?.name ?? ''),
      code,
      description: (data as any)?.description ? String((data as any).description) : null,
      parentId: (data as any)?.parentId ? String((data as any).parentId) : null,
      sortOrder: Number.isFinite(Number((data as any)?.sortOrder)) ? Number((data as any).sortOrder) : 0,
      icon: (data as any)?.icon ? String((data as any).icon) : null,
    };
    return this.prisma.knowledgeCategory.create({ data: payload });
  }
  async updateCategory(id: string, data: any) {
    const payload: any = {
      name: data?.name != null ? String(data.name) : undefined,
      description: data?.description != null ? String(data.description) : undefined,
      parentId: data?.parentId ? String(data.parentId) : null,
      sortOrder: data?.sortOrder != null && Number.isFinite(Number(data.sortOrder)) ? Number(data.sortOrder) : undefined,
      icon: data?.icon != null ? (data.icon ? String(data.icon) : null) : undefined,
    };
    if (data?.code != null && String(data.code).trim()) payload.code = String(data.code).trim();
    return this.prisma.knowledgeCategory.update({ where: { id }, data: payload });
  }
  async deleteCategory(id: string) { await this.prisma.knowledgeCategory.delete({ where: { id } }); }

  // ── 文章 ──
  async findArticles(query: { categoryId?: string; keyword?: string; status?: string; page?: number; pageSize?: number }) {
    const page = query.page || 1; const pageSize = query.pageSize || 20;
    const where: any = {};
    if (query.status) where.status = query.status;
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
    const categoryId = data.categoryId ? String(data.categoryId).trim() : '';
    const summary = data.summary ? String(data.summary) : '';
    const tags = data.tags ? String(data.tags) : '';
    return this.prisma.knowledgeArticle.create({
      data: {
        title: String(data.title),
        content: String(data.content),
        summary: summary.trim() ? summary : null,
        categoryId: categoryId ? categoryId : null,
        authorId: String(data.authorId),
        tags: tags.trim() ? tags : null,
        status: (data.status || 'DRAFT') as any,
        publishedAt: data.status === 'PUBLISHED' ? new Date() : undefined,
      },
    });
  }

  async updateArticle(id: string, data: any) {
    if (data.status === 'PUBLISHED') data.publishedAt = new Date();
    const categoryId = data?.categoryId ? String(data.categoryId).trim() : '';
    const summary = data?.summary != null ? String(data.summary) : undefined;
    const tags = data?.tags != null ? String(data.tags) : undefined;
    const coverImage = data?.coverImage != null ? String(data.coverImage) : undefined;
    const payload: any = { ...data };
    if (data?.categoryId !== undefined) payload.categoryId = categoryId ? categoryId : null;
    if (summary !== undefined) payload.summary = summary.trim() ? summary : null;
    if (tags !== undefined) payload.tags = tags.trim() ? tags : null;
    if (coverImage !== undefined) payload.coverImage = coverImage.trim() ? coverImage : null;
    return this.prisma.knowledgeArticle.update({ where: { id }, data: payload });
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
